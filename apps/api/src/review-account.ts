/**
 * The store reviewer account (#120): Google Play and App Store reviewers sign in to a
 * fixed email with a fixed sign-in code, since they cannot read a code sent to our inbox.
 * It is an ordinary account; only the code is static and no email is sent.
 */
export interface ReviewAccount {
  /** Trimmed and lower-cased, as Better Auth stores emails. */
  email: string;
  /** Exactly 6 digits. Never log it, report it or return it. */
  otp: string;
}

/** Normalizes an email for comparison with the review account's. */
export const normalizeEmail = (email: string): string => email.trim().toLowerCase();

/** True when `email` is the review account's (case-insensitive, trimmed). */
export const isReviewAccountEmail = (account: ReviewAccount | undefined, email: string): boolean =>
  !!account && normalizeEmail(email) === account.email;

/**
 * `REVIEW_ACCOUNT_EMAIL` + `REVIEW_ACCOUNT_OTP`. Both unset (or empty) = feature off
 * (`undefined`). Throws when only one is set or the code is not exactly 6 digits; the
 * message never contains the code.
 */
export function reviewAccountFromEnv(env: Record<string, string | undefined>): ReviewAccount | undefined {
  const email = normalizeEmail(env.REVIEW_ACCOUNT_EMAIL ?? '');
  const otp = (env.REVIEW_ACCOUNT_OTP ?? '').trim();
  if (!email && !otp) return undefined;
  if (!email) throw new Error('REVIEW_ACCOUNT_OTP is set without REVIEW_ACCOUNT_EMAIL: set both or neither');
  if (!otp) throw new Error('REVIEW_ACCOUNT_EMAIL is set without REVIEW_ACCOUNT_OTP: set both or neither');
  if (!/^\d{6}$/.test(otp)) throw new Error('REVIEW_ACCOUNT_OTP must be exactly 6 digits');
  if (!/^[^\s@]+@[^\s@]+$/.test(email)) throw new Error('REVIEW_ACCOUNT_EMAIL is not an email address');
  return { email, otp };
}
