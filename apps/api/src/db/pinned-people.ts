import { pgTable, primaryKey, timestamp, uuid } from 'drizzle-orm/pg-core';
import { user } from './auth-schema';

/** Pinned people (GLOSSARY, ADR-0035): private to `userId`; the pinned user is never told. */
export const pinnedPeople = pgTable(
  'pinned_people',
  {
    userId: uuid()
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    pinnedUserId: uuid()
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.pinnedUserId] })],
);
