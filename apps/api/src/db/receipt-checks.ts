import { index, integer, pgEnum, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { photos } from './photos';

export const receiptCheckOutcome = pgEnum('receipt_check_outcome', ['receipt', 'not_receipt', 'failed']);

/**
 * Checks that receipt photos show a receipt (ADR-0037): one row per photo, made
 * by the first attempt. A `not_receipt` outcome also files a report
 * (`content_reports`), which holds the admin's decision. The row outlives the
 * photo for the usage in the admin panel and is deleted after 12 months.
 */
export const receiptChecks = pgTable(
  'receipt_checks',
  {
    id: uuid().primaryKey().defaultRandom(),
    photoId: uuid()
      .unique()
      .references(() => photos.id, { onDelete: 'set null' }),
    createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
    attempts: integer().notNull().default(1),
    lastAttemptAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
    /** `null` until an attempt succeeds or the last one fails. */
    outcome: receiptCheckOutcome(),
    /** As reported by the provider, tokens of all attempts together. */
    model: text(),
    inputTokens: integer().notNull().default(0),
    outputTokens: integer().notNull().default(0),
  },
  (t) => [index('receipt_checks_created_at_idx').on(t.createdAt)],
);
