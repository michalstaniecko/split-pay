import { boolean, jsonb, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

/**
 * In-app notices (ADR-0033), inserted with SQL until the admin panel has a
 * form (runbook). Columns mirror `AppNotice` (`@split-pay/shared`); `/app-config`
 * parses each row with it, so a row that does not parse is never served.
 */
export const appNotices = pgTable('app_notices', {
  id: uuid().primaryKey().defaultRandom(),
  /** Shown while the app version is at most this (`MAJOR.MINOR.PATCH`). */
  maxVersion: text().notNull(),
  /** Shown from this version on; null = every version up to `maxVersion`. */
  minVersion: text(),
  /** `ios`, `android`. */
  platforms: text().array().notNull(),
  startsAt: timestamp({ withTimezone: true }),
  endsAt: timestamp({ withTimezone: true }),
  /** `banner` or `modal`. */
  presentation: text().notNull(),
  dismissible: boolean().notNull(),
  /** `"store"` or `{"url": "https://…"}`; null = no button. */
  action: jsonb(),
  /** `{"en": {"title", "body", "actionLabel"?}, "pl"?: {…}}`. */
  text: jsonb().notNull(),
  createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
});
