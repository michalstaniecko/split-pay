import { index, integer, pgEnum, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { user } from './auth-schema';

export const receiptReadingOutcome = pgEnum('receipt_reading_outcome', ['read', 'unreadable', 'failed']);

/**
 * Receipt readings asked for (ADR-0036), for the daily limits and the usage
 * in the admin panel: no photo, no result. The account is forgotten after
 * 30 days or with the account, the row after 12 months (`reading-log.ts`).
 */
export const receiptReadings = pgTable(
  'receipt_readings',
  {
    id: uuid().primaryKey().defaultRandom(),
    requestedBy: uuid().references(() => user.id, { onDelete: 'set null' }),
    requestedAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
    /** `null` while the provider is working, or when the API stopped meanwhile. */
    outcome: receiptReadingOutcome(),
    /** As reported by the provider; `null` when it answered without them. */
    model: text(),
    inputTokens: integer(),
    outputTokens: integer(),
  },
  (t) => [
    index('receipt_readings_requested_by_requested_at_idx').on(t.requestedBy, t.requestedAt),
    index('receipt_readings_requested_at_idx').on(t.requestedAt),
  ],
);
