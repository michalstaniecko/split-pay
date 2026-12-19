import type { ReportKind, ReportReason, ReportResolution, ReportSnapshot } from '@split-pay/shared';
import { index, jsonb, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { user } from './auth-schema';

/**
 * Content reports (DSA, #27, #220): someone reported a photo, an entry, a
 * member's name or a group. Kept after the content is removed (no FK on
 * `targetId` or `groupId`) as the record of the decision. Accounts go null
 * when deleted (ADR-0010). Open = `resolvedAt` null.
 */
export const contentReports = pgTable(
  'content_reports',
  {
    id: uuid().primaryKey().defaultRandom(),
    kind: text().$type<ReportKind>().notNull(),
    /** The photo, entry, member or group (by `kind`). */
    targetId: uuid().notNull(),
    /** The group the content is in; `null` for photos. */
    groupId: uuid(),
    /** The account an admin may block: the uploader, the author or whoever set the name. */
    reportedUserId: uuid().references(() => user.id, { onDelete: 'set null' }),
    reporterId: uuid().references(() => user.id, { onDelete: 'set null' }),
    reason: text().$type<ReportReason>().notNull(),
    details: text().notNull(),
    /** The reported text at report time; `null` for photos. */
    snapshot: jsonb().$type<ReportSnapshot>(),
    createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
    resolvedAt: timestamp({ withTimezone: true }),
    resolution: text().$type<ReportResolution>(),
    /** Email of the admin who closed the report. */
    resolvedBy: text(),
  },
  (t) => [index('content_reports_target_id_idx').on(t.targetId), index('content_reports_resolved_at_idx').on(t.resolvedAt)],
);

/**
 * Blocked emails (#27, #160): blocking deletes the account's sessions; a new
 * sign-in reaches only account deletion (#48, `requireUser` and `auth.ts`).
 * Keyed by the normalized email (`normalizeEmail`), not the user, so the
 * block outlives account deletion: a new account for the same email starts
 * blocked (ADR-0029). Removing the row unblocks: an unblock deletes it, so
 * the email is kept only while the block is active (#180).
 */
export const accountBlocks = pgTable('account_blocks', {
  /** Trimmed and lowercased. */
  email: text().primaryKey(),
  reason: text().notNull(),
  /** Email of the admin who blocked the account. */
  blockedBy: text().notNull(),
  blockedAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
});

/** What an admin did (#166); the reported-content removals by kind (#220). */
export const ADMIN_ACTION_KINDS = [
  'photo.delete',
  'entry.delete',
  'member.rename',
  'group.rename',
  'report.dismiss',
  'user.block',
  'user.unblock',
  'entitlement.grant',
  'entitlement.revoke',
] as const;
export type AdminActionKind = (typeof ADMIN_ACTION_KINDS)[number];

/**
 * The admin action log (#166, ADR-0030): one row per mutating `/admin/*`
 * request, written in the same transaction as the action. Append-only: the
 * API never updates or deletes a row; admins read it with `GET /admin/actions` (#185). No FKs, so the record outlives the
 * photo, report or account it is about. Entries older than 12 months are
 * deleted by the daily retention job (#180, `admin-action-retention.ts`).
 */
export const adminActions = pgTable(
  'admin_actions',
  {
    id: uuid().primaryKey().defaultRandom(),
    /** Email of the admin who acted. */
    adminEmail: text().notNull(),
    action: text().$type<AdminActionKind>().notNull(),
    /** The user, photo, entry, member, group or report acted on (by `action`). */
    targetId: uuid().notNull(),
    /** What the action changed, e.g. the reason of a block, or the block an unblock removed. */
    details: jsonb().$type<Record<string, unknown>>().notNull(),
    createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index('admin_actions_target_id_idx').on(t.targetId), index('admin_actions_created_at_idx').on(t.createdAt)],
);
