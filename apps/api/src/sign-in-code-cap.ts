import { createHmac } from 'node:crypto';
import type { BetterAuthPlugin } from 'better-auth';
import { APIError, createAuthMiddleware } from 'better-auth/api';
import { lte, sql } from 'drizzle-orm';
import type { Db } from './db/client';
import { signInCodeSends } from './db/sign-in-codes';
import { normalizeEmail } from './routes/moderation';

/**
 * Sign-in codes one email can get, from any number of IPs (#164, ADR-0031): stops email
 * flooding and caps the guesses at a code (3 attempts each) per email.
 */
export const SIGN_IN_CODE_CAP = { max: 5, windowSeconds: 60 * 60 } as const;

/**
 * Better Auth endpoints that create and email a code for the `email` in their body. The
 * last two are for password reset, which split-pay does not use, but they still email
 * existing users.
 */
export const CODE_SENDING_PATHS: readonly string[] = [
  '/email-otp/send-verification-otp',
  '/email-otp/request-password-reset',
  '/forget-password/email-otp',
];

/**
 * Whether the sign-in code limits apply: the per-email cap here and Better Auth's per-IP
 * limit (ADR-0031). `off` is for internal testing before the store launch only.
 */
export type SignInLimits = 'on' | 'off';

/**
 * `SIGN_IN_LIMITS`: `on` or `off` (any case). Unset or empty = `on`. Throws on any other
 * value, so a typo cannot silently turn the limits off.
 */
export function signInLimitsFromEnv(env: Record<string, string | undefined>): SignInLimits {
  const value = (env.SIGN_IN_LIMITS ?? '').trim().toLowerCase();
  if (value === '' || value === 'on') return 'on';
  if (value === 'off') return 'off';
  throw new Error('SIGN_IN_LIMITS must be on or off');
}

/** Same answer as Better Auth's own rate limit, for every email, so it reveals nothing about the account. */
const TOO_MANY_REQUESTS = { code: 'TOO_MANY_REQUESTS', message: 'Too many requests. Please try again later.' };

/** Keyed on the same normalized email as account blocks (ADR-0029), so the two cannot drift apart. */
const emailHash = (secret: string, email: string) =>
  createHmac('sha256', secret).update(normalizeEmail(email)).digest('hex');

/**
 * Counts one code request for `email` and tells whether it is within `SIGN_IN_CODE_CAP`.
 * The window starts at the first request and lasts `windowSeconds`; refused requests count
 * too but do not extend it. Atomic (one upsert), so concurrent requests cannot overshoot.
 */
export async function consumeSignInCode(
  db: Db,
  secret: string,
  email: string,
  now: Date = new Date(),
): Promise<boolean> {
  const windowStart = new Date(now.getTime() - SIGN_IN_CODE_CAP.windowSeconds * 1000).toISOString();
  const nowIso = now.toISOString();
  // Ended windows: drop them so the table only holds emails that asked within the last hour.
  await db.delete(signInCodeSends).where(lte(signInCodeSends.windowStartedAt, new Date(windowStart)));
  const ended = sql`${signInCodeSends.windowStartedAt} <= ${windowStart}::timestamptz`;
  const [row] = await db
    .insert(signInCodeSends)
    .values({ emailHash: emailHash(secret, email), windowStartedAt: now, count: 1 })
    .onConflictDoUpdate({
      target: signInCodeSends.emailHash,
      set: {
        count: sql`CASE WHEN ${ended} THEN 1 ELSE ${signInCodeSends.count} + 1 END`,
        windowStartedAt: sql`CASE WHEN ${ended} THEN ${nowIso}::timestamptz ELSE ${signInCodeSends.windowStartedAt} END`,
      },
    })
    .returning({ count: signInCodeSends.count });
  return !!row && row.count <= SIGN_IN_CODE_CAP.max;
}

/**
 * Better Auth plugin: refuses a code request over the per-email cap with 429 before a code
 * is created, so the code the user already has stays valid and no fresh attempts are given.
 */
export const signInCodeCap = (deps: { db: Db; secret: string }) =>
  ({
    id: 'sign-in-code-cap',
    hooks: {
      before: [
        {
          matcher: (ctx) => CODE_SENDING_PATHS.includes(ctx.path ?? ''),
          handler: createAuthMiddleware(async (ctx) => {
            const email: unknown = ctx.body?.email;
            // A missing or malformed email is left to Better Auth's validation.
            if (typeof email !== 'string' || email.trim() === '') return;
            if (!(await consumeSignInCode(deps.db, deps.secret, email))) {
              throw APIError.from('TOO_MANY_REQUESTS', TOO_MANY_REQUESTS);
            }
          }),
        },
      ],
    },
  }) satisfies BetterAuthPlugin;
