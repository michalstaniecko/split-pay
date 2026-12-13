import { describe, expect, it } from 'vitest';
import { parseAdminEmails } from './middleware/require-admin';
import { assertReviewAccountIsNotAdmin, isReviewAccountEmail, reviewAccountFromEnv } from './review-account';

describe('reviewAccountFromEnv', () => {
  it('is off when neither variable is set (or both are empty)', () => {
    expect(reviewAccountFromEnv({})).toBeUndefined();
    expect(reviewAccountFromEnv({ REVIEW_ACCOUNT_EMAIL: '', REVIEW_ACCOUNT_OTP: ' ' })).toBeUndefined();
  });

  it('returns the trimmed, lower-cased email and the code when both are set', () => {
    expect(reviewAccountFromEnv({ REVIEW_ACCOUNT_EMAIL: ' Review@Tabwick.app ', REVIEW_ACCOUNT_OTP: '024680' })).toEqual({
      email: 'review@tabwick.app',
      otp: '024680',
    });
  });

  it('refuses to start when only one of the two is set, naming the missing one', () => {
    expect(() => reviewAccountFromEnv({ REVIEW_ACCOUNT_EMAIL: 'review@tabwick.app' })).toThrow(/REVIEW_ACCOUNT_OTP/);
    expect(() => reviewAccountFromEnv({ REVIEW_ACCOUNT_OTP: '024680' })).toThrow(/REVIEW_ACCOUNT_EMAIL/);
    expect(() => reviewAccountFromEnv({ REVIEW_ACCOUNT_EMAIL: '', REVIEW_ACCOUNT_OTP: '024680' })).toThrow(
      /REVIEW_ACCOUNT_EMAIL/,
    );
  });

  it('refuses a code that is not exactly 6 digits, without echoing it', () => {
    for (const REVIEW_ACCOUNT_OTP of ['12345', '1234567', '12345a', '12 456', '１２３４５６']) {
      expect(() => reviewAccountFromEnv({ REVIEW_ACCOUNT_EMAIL: 'review@tabwick.app', REVIEW_ACCOUNT_OTP })).toThrow(
        expect.objectContaining({ message: expect.not.stringContaining(REVIEW_ACCOUNT_OTP) }),
      );
      expect(() => reviewAccountFromEnv({ REVIEW_ACCOUNT_EMAIL: 'review@tabwick.app', REVIEW_ACCOUNT_OTP })).toThrow(
        /exactly 6 digits/,
      );
    }
  });

  it('refuses an email that is not an address', () => {
    expect(() => reviewAccountFromEnv({ REVIEW_ACCOUNT_EMAIL: 'review', REVIEW_ACCOUNT_OTP: '024680' })).toThrow(
      /REVIEW_ACCOUNT_EMAIL/,
    );
  });
});

describe('isReviewAccountEmail', () => {
  const account = { email: 'review@tabwick.app', otp: '024680' };

  it('matches case-insensitively and ignores surrounding spaces', () => {
    expect(isReviewAccountEmail(account, 'review@tabwick.app')).toBe(true);
    expect(isReviewAccountEmail(account, ' REVIEW@Tabwick.App ')).toBe(true);
    expect(isReviewAccountEmail(account, 'ania@example.com')).toBe(false);
  });

  it('matches nothing when the feature is off', () => {
    expect(isReviewAccountEmail(undefined, 'review@tabwick.app')).toBe(false);
  });
});

describe('assertReviewAccountIsNotAdmin (#163)', () => {
  const account = { email: 'review@tabwick.app', otp: '024680' };

  it('refuses to start when the review account email is also an admin email, case-insensitively', () => {
    const adminEmails = parseAdminEmails('owner@tabwick.app, Review@Tabwick.App ');
    expect(() => assertReviewAccountIsNotAdmin(account, adminEmails)).toThrow(/REVIEW_ACCOUNT_EMAIL.*ADMIN_EMAILS/);
    expect(() => assertReviewAccountIsNotAdmin(account, [' REVIEW@tabwick.app'])).toThrow(/ADMIN_EMAILS/);
  });

  it('allows a review account that is not an admin, and no review account at all', () => {
    expect(() => assertReviewAccountIsNotAdmin(account, ['owner@tabwick.app'])).not.toThrow();
    expect(() => assertReviewAccountIsNotAdmin(account, [])).not.toThrow();
    expect(() => assertReviewAccountIsNotAdmin(undefined, ['review@tabwick.app'])).not.toThrow();
  });

  it('never echoes the code', () => {
    expect(() => assertReviewAccountIsNotAdmin(account, ['review@tabwick.app'])).toThrow(
      expect.objectContaining({ message: expect.not.stringContaining('024680') }),
    );
  });
});
