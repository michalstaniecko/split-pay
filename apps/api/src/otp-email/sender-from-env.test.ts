import { describe, expect, it } from 'vitest';
import type { OtpSender } from './message';
import { otpSenderFromEnv } from './sender-from-env';

const logSender: OtpSender = { send: async () => {} };

describe('otpSenderFromEnv', () => {
  it('uses ZeptoMail without a warning when ZEPTOMAIL_TOKEN is set, in every environment', () => {
    for (const SENTRY_ENVIRONMENT of ['production', 'staging', undefined]) {
      const choice = otpSenderFromEnv({ ZEPTOMAIL_TOKEN: 'secret-token', SENTRY_ENVIRONMENT }, logSender);

      expect(choice.otpSender).not.toBe(logSender);
      expect(choice.warning).toBeUndefined();
    }
  });

  it('refuses to start in production without ZEPTOMAIL_TOKEN, naming the variable', () => {
    expect(() => otpSenderFromEnv({ SENTRY_ENVIRONMENT: 'production' }, logSender)).toThrow(/ZEPTOMAIL_TOKEN/);
    expect(() => otpSenderFromEnv({ SENTRY_ENVIRONMENT: 'production', ZEPTOMAIL_TOKEN: '' }, logSender)).toThrow(
      /ZEPTOMAIL_TOKEN/,
    );
  });

  it('falls back to the log with a warning outside production', () => {
    for (const SENTRY_ENVIRONMENT of ['staging', undefined]) {
      const choice = otpSenderFromEnv({ SENTRY_ENVIRONMENT }, logSender);

      expect(choice.otpSender).toBe(logSender);
      expect(choice.warning).toContain('ZEPTOMAIL_TOKEN');
    }
  });
});
