import type { AppPlatform, FeedbackKind, FeedbackResolution } from '@split-pay/shared';
import { index, integer, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { user } from './auth-schema';

/**
 * Users' feedback about the app, for the admins. Open = `resolvedAt` null.
 * Deleted with its author's account; an issue already made from it stays on GitHub.
 */
export const feedback = pgTable(
  'feedback',
  {
    id: uuid().primaryKey().defaultRandom(),
    authorId: uuid()
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    kind: text().$type<FeedbackKind>().notNull(),
    message: text().notNull(),
    /** The app build it was sent from; null when the request named none. */
    platform: text().$type<AppPlatform>(),
    appVersion: text(),
    createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
    resolvedAt: timestamp({ withTimezone: true }),
    resolution: text().$type<FeedbackResolution>(),
    /** Email of the admin who closed it. */
    resolvedBy: text(),
    /** The GitHub issue made from it. */
    issueNumber: integer(),
    issueUrl: text(),
  },
  (t) => [
    index('feedback_author_id_created_at_idx').on(t.authorId, t.createdAt),
    index('feedback_resolved_at_idx').on(t.resolvedAt),
  ],
);
