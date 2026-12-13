import { expo } from '@better-auth/expo';
import { ACCOUNT_BLOCKED } from '@split-pay/shared';
import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { APIError, createAuthMiddleware, getSessionFromCtx } from 'better-auth/api';
import { emailOTP } from 'better-auth/plugins';
import { otpLocaleFromHeader } from './otp-email/locale';
import { OTP_EXPIRES_IN_SECONDS, type OtpSender } from './otp-email/message';
import type { Db } from './db/client';
import * as authSchema from './db/auth-schema';
import { blockedSessionMayUseAuth } from './blocked-session';
import { isAdminEmail } from './middleware/require-admin';
import { isReviewAccountEmail, type ReviewAccount } from './review-account';
import { signInCodeCap } from './sign-in-code-cap';
import { isEmailBlocked } from './routes/moderation';

/** Development sender: writes the code to the API log. */
export const devOtpSender: OtpSender = {
  async send({ email, otp, type, locale }) {
    console.log(`[otp] ${type} code (${locale}) for ${email}: ${otp}`);
  },
};

export interface AuthDeps {
  db: Db;
  otpSender: OtpSender;
  /**
   * Better Auth's per-IP rate limit (ADR-0031). Unset = Better Auth's default: on only when
   * NODE_ENV=production, so tests turn it on explicitly.
   */
  ipRateLimit?: boolean;
  /**
   * Called when a code could not be delivered (reported to Sentry). The error must not
   * carry the email, the code or the provider token.
   */
  onOtpError?: (error: unknown) => void;
  /** Public origin of the API (BETTER_AUTH_URL). */
  baseURL: string;
  /** BETTER_AUTH_SECRET, 32+ characters. */
  secret: string;
  trustedOrigins?: string[];
  /**
   * Browser origins of the web app (`WEB_AUTH_ORIGINS`, ADR-0028, #169), trusted for sign-in. From them,
   * only `adminEmails` get a sign-in code: the web is the admin panel only.
   */
  webOrigins?: readonly string[];
  /** `ADMIN_EMAILS` (lowercase). */
  adminEmails?: readonly string[];
  /**
   * Store reviewer account (#120): sign-in codes for this email are always `otp` and no
   * email is sent. Unset = every address gets a random emailed code.
   */
  reviewAccount?: ReviewAccount;
}

/** Better Auth with email OTP only — no passwords (SPEC: Auth). */
export const createAuth = (deps: AuthDeps) =>
  betterAuth({
    baseURL: deps.baseURL,
    secret: deps.secret,
    basePath: '/api/auth',
    database: drizzleAdapter(deps.db, { provider: 'pg', schema: authSchema }),
    // Member.userId is a UUID in the shared model.
    advanced: {
      database: { generateId: 'uuid' },
      // Better Auth turns origin checks off when NODE_ENV=test; keep them on so
      // API tests see production behaviour.
      disableOriginCheck: false,
      // Rate limits key on the client IP (#164, ADR-0031). Traefik, the only proxy in front of
      // the API, appends the address it saw to X-Forwarded-For, after anything the client sent.
      // Setting `trustedProxies` makes Better Auth read the chain from the right, so it takes
      // that last, unspoofable hop. Loopback never forwards to us; it is listed only to turn
      // right-to-left reading on. A proxy added in front of Traefik must be listed here.
      ipAddress: { ipAddressHeaders: ['x-forwarded-for'], trustedProxies: ['127.0.0.1', '::1'] },
    },
    // Per IP, in memory: one API instance, and a restart only forgets the last 10 minutes.
    // The per-email cap on codes is in `sign-in-code-cap.ts`, in Postgres (ADR-0031).
    rateLimit: {
      ...(deps.ipRateLimit === undefined ? {} : { enabled: deps.ipRateLimit }),
      storage: 'memory',
      customRules: {
        '/email-otp/send-verification-otp': { window: 600, max: 5 },
        '/sign-in/email-otp': { window: 600, max: 10 },
      },
    },
    // A blocked session reaches only what `blocked-session.ts` allows (#48,
    // ADR-0019). Sign-in itself has no session yet, so it passes. The API
    // routes check blocking in `requireUser`.
    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        if (blockedSessionMayUseAuth(ctx.path)) return;
        const current = await getSessionFromCtx(ctx);
        if (current && (await isEmailBlocked(deps.db, current.user.email))) {
          throw APIError.from('FORBIDDEN', { code: ACCOUNT_BLOCKED, message: 'This account is blocked.' });
        }
      }),
    },
    // `tabwick://` is the app scheme (app.json); expo() adds exp:// in development.
    trustedOrigins: ['tabwick://', ...(deps.webOrigins ?? []), ...(deps.trustedOrigins ?? [])],
    plugins: [
      emailOTP({
        otpLength: 6,
        expiresIn: OTP_EXPIRES_IN_SECONDS,
        allowedAttempts: 3,
        // The review account's sign-in code is static (#120); `undefined` = Better Auth's
        // random generator. Stored and verified like any code, so expiry and attempts apply.
        generateOTP: ({ email, type }) =>
          type === 'sign-in' && isReviewAccountEmail(deps.reviewAccount, email) ? deps.reviewAccount?.otp : undefined,
        async sendVerificationOTP({ email, otp, type }, ctx) {
          // The reviewer already knows the code; nothing is sent or logged.
          if (type === 'sign-in' && isReviewAccountEmail(deps.reviewAccount, email)) return;
          const headers = ctx?.headers ?? ctx?.request?.headers;
          // The web is the admin panel only (ADR-0028): from a web origin, no code goes to
          // anyone else. The response is the same, so it does not reveal who is an admin.
          const origin = headers?.get('origin');
          if (origin && deps.webOrigins?.includes(origin) && !isAdminEmail(deps.adminEmails ?? [], email)) return;
          const locale = otpLocaleFromHeader(headers?.get('accept-language'));
          // Not awaited on purpose: response time must not reveal delivery (Better Auth docs).
          void deps.otpSender.send({ email, otp, type, locale }).catch((error: unknown) => {
            console.error('[otp] delivery failed', error);
            deps.onOtpError?.(error);
          });
        },
      }),
      expo(),
      signInCodeCap({ db: deps.db, secret: deps.secret }),
    ],
  });

export type Auth = ReturnType<typeof createAuth>;
export type SessionUser = Auth['$Infer']['Session']['user'];
export type Session = Auth['$Infer']['Session']['session'];
