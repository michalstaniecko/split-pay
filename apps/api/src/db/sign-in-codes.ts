import { integer, pgTable, text, timestamp } from 'drizzle-orm/pg-core';

/**
 * How many sign-in codes each email got in its current window (#164, ADR-0031). Keyed by
 * an HMAC of the normalized email, so addresses of people who never signed up are not
 * stored in clear. Rows whose window has ended are deleted on the next send.
 */
export const signInCodeSends = pgTable('sign_in_code_sends', {
  /** HMAC-SHA256 (keyed with BETTER_AUTH_SECRET) of the trimmed, lowercased email, hex. */
  emailHash: text().primaryKey(),
  /** When the first code of the current window was requested. */
  windowStartedAt: timestamp({ withTimezone: true }).notNull(),
  /** Codes requested in the current window, including refused ones. */
  count: integer().notNull(),
});
