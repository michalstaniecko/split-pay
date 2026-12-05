import type { OtpSender } from './message';
import { zeptoMailOtpSenderFromEnv } from './zeptomail';

export interface OtpSenderChoice {
  otpSender: OtpSender;
  /** Startup warning to print, when codes go to the log. Never contains a code or an email. */
  warning?: string;
}

/**
 * The `OtpSender` for the API's environment (#117): ZeptoMail when `ZEPTOMAIL_TOKEN`
 * is set. Without it, `fallback` (codes go to the log) with a warning, except in
 * production (`SENTRY_ENVIRONMENT=production`), where it throws: codes in the log
 * let anyone with log access sign in as any user.
 */
export function otpSenderFromEnv(env: Record<string, string | undefined>, fallback: OtpSender): OtpSenderChoice {
  const zeptoMail = zeptoMailOtpSenderFromEnv(env);
  if (zeptoMail) return { otpSender: zeptoMail };
  if (env.SENTRY_ENVIRONMENT === 'production') {
    throw new Error('Missing environment variable ZEPTOMAIL_TOKEN: required in production to email sign-in codes');
  }
  return {
    otpSender: fallback,
    warning: '[otp] ZEPTOMAIL_TOKEN not set: sign-in codes are written to the log instead of emailed',
  };
}
