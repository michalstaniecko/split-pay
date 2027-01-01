import { index, pgTable, timestamp, uuid } from 'drizzle-orm/pg-core';
import { user } from './auth-schema';

/**
 * Receipt readings asked for (ADR-0036), only to count the daily limit: no
 * photo, no result. A user's rows older than the limit's window are deleted
 * with their next reading, and all of them with the account.
 */
export const receiptReadings = pgTable(
  'receipt_readings',
  {
    id: uuid().primaryKey().defaultRandom(),
    requestedBy: uuid()
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    requestedAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index('receipt_readings_requested_by_requested_at_idx').on(t.requestedBy, t.requestedAt)],
);
