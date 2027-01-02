import { zValidator } from '@hono/zod-validator';
import {
  AccountBlockRequest,
  EntitlementGrantRequest,
  ContentReportRequest,
  DEFAULT_GROUP_EMOJI,
  Id,
  isGrantActive,
  REDACTED_TEXT,
  type ReportTargetKind,
} from '@split-pay/shared';
import { and, asc, desc, eq, inArray, isNull, sql } from 'drizzle-orm';
import { type AnyPgColumn, alias } from 'drizzle-orm/pg-core';
import { Hono, type MiddlewareHandler } from 'hono';
import { z } from 'zod';
import type { Db } from '../db/client';
import {
  ADMIN_ACTION_KINDS,
  accountBlocks,
  type AdminActionKind,
  adminActions,
  avatarRemovals,
  changes,
  claims,
  contentReports,
  entries,
  groups,
  members,
  photos,
  type ReportSnapshot,
  session,
  user,
} from '../db/schema';
import { adminEntitlements } from '../entitlements';
import { isAdminEmail } from '../middleware/require-admin';
import type { AuthEnv } from '../middleware/require-user';
import type { ObjectStorage } from '../storage/object-storage';
import { findMyGroup } from './group-access';
import { deletePhotos, READ_URL_SECONDS } from './photos';

/**
 * Content reporting and moderation (#27, #220, DSA, App Store 1.2; ADR-0032).
 * - `POST /reports`: anyone signed in reports what they can see — a receipt
 *   of their group, the avatar of someone sharing a group with them, an
 *   entry, a member or a group of theirs. Anything else is 404 (existence
 *   not revealed); the answer carries nothing beyond "reported", so a report
 *   grants no access.
 * - `/admin/*`: app-wide admins (ADMIN_EMAILS allowlist, no group roles —
 *   ADR-0008) review open reports, remove photos, redact entry titles,
 *   member names and group names (not undoable), dismiss reports,
 *   block/unblock accounts, and read the admin action log (#185). A block is on the account's email, so it
 *   outlives account deletion (#160). A blocked account loses its sessions (401). It
 *   can sign in again, but that session reaches only `/me` and account
 *   deletion (#48); everything else is 403 `account_blocked`. Admins also
 *   grant and revoke ad-free (#134): by email, since a person asks for it and
 *   the admin knows only their email.
 */

const notFound = { error: 'not_found' as const };

/** The key of a block (#160): trimmed and lowercased, so no case or whitespace variant gets past it. */
export const normalizeEmail = (email: string) => email.trim().toLowerCase();

/** The `user` column matching a normalized email (for joins with `account_blocks`). */
const normalizedEmailOf = (column: AnyPgColumn) => sql<string>`lower(trim(${column}))`;

/**
 * True when an admin blocked this email. Blocks are keyed by email, not the
 * user (#160, ADR-0029): deleting the account and signing in again with the
 * same email gives a blocked account.
 */
export async function isEmailBlocked(db: Pick<Db, 'select'>, email: string): Promise<boolean> {
  const [row] = await db
    .select({ email: accountBlocks.email })
    .from(accountBlocks)
    .where(eq(accountBlocks.email, normalizeEmail(email)));
  return !!row;
}

/** A database handle or an open transaction. */
type Tx = Pick<Db, 'select' | 'insert' | 'update' | 'delete' | 'execute'>;

/**
 * Appends to the admin action log (#166, ADR-0030). Call it inside the
 * action's transaction, so there is no action without its record and no
 * record without its action. The log is append-only: nothing updates it, and only
 * the retention job deletes entries older than 12 months (#180).
 */
export const recordAdminAction = (
  tx: Pick<Db, 'insert'>,
  entry: { adminEmail: string; action: AdminActionKind; targetId: string; details?: Record<string, unknown> },
) => tx.insert(adminActions).values({ ...entry, details: entry.details ?? {} });

const ADMIN_LOG_DEFAULT_LIMIT = 50;
const ADMIN_LOG_MAX_LIMIT = 100;

/** `GET /admin/actions` (#185): one page of the admin action log, optionally filtered. */
const AdminActionsQuery = z.object({
  /** `nextCursor` of the previous page (an entry id): only entries older than it. */
  cursor: Id.optional(),
  limit: z
    .string()
    .regex(/^\d{1,3}$/)
    .transform(Number)
    .pipe(z.number().int().min(1).max(ADMIN_LOG_MAX_LIMIT))
    .optional(),
  /** The user, photo, report, entry, member, group or notice acted on. */
  targetId: Id.optional(),
  action: z.enum(ADMIN_ACTION_KINDS).optional(),
  /** The admin who acted; case and surrounding whitespace don't matter. */
  adminEmail: z.string().trim().min(1).optional(),
});

/** Do the two users share a group? */
async function shareAGroup(db: Db, a: string, b: string): Promise<boolean> {
  const other = alias(members, 'other');
  const [row] = await db
    .select({ groupId: members.groupId })
    .from(members)
    .innerJoin(other, and(eq(other.groupId, members.groupId), eq(other.userId, b)))
    .where(eq(members.userId, a))
    .limit(1);
  return !!row;
}

/** The photo, if `userId` can see it in the app (receipt: group member; avatar: current, shares a group). */
async function visiblePhoto(db: Db, photoId: string, userId: string) {
  const [photo] = await db.select().from(photos).where(eq(photos.id, photoId));
  if (!photo) return undefined;
  if (photo.kind === 'receipt') {
    return photo.groupId && (await findMyGroup(db, photo.groupId, userId)) ? photo : undefined;
  }
  if (!photo.attachedAt || !photo.uploadedBy) return undefined;
  return photo.uploadedBy === userId || (await shareAGroup(db, userId, photo.uploadedBy)) ? photo : undefined;
}

/** What a new report is about: its target, the account behind it and the text to keep. */
interface ReportTarget {
  targetId: string;
  photoKind: 'receipt' | 'avatar' | null;
  groupId: string | null;
  reportedUserId: string | null;
  snapshot: ReportSnapshot | null;
}

/** The account with this id, if it still exists (an entry author's `createdBy` has no FK). */
async function existingUserId(db: Db, userId: string | null): Promise<string | null> {
  if (!userId) return null;
  const [row] = await db.select({ id: user.id }).from(user).where(eq(user.id, userId));
  return row?.id ?? null;
}

/** The reported target, if `userId` can see it in the app; `undefined` answers 404. */
async function visibleTarget(db: Db, request: ContentReportRequest, userId: string): Promise<ReportTarget | undefined> {
  if (request.kind === 'photo') {
    const photo = await visiblePhoto(db, request.photoId, userId);
    if (!photo) return undefined;
    return { targetId: photo.id, photoKind: photo.kind, groupId: photo.groupId, reportedUserId: photo.uploadedBy, snapshot: null };
  }
  const group = await findMyGroup(db, request.groupId, userId);
  if (!group) return undefined;
  if (request.kind === 'entry') {
    const [entry] = await db
      .select({ id: entries.id, title: entries.title, createdBy: entries.createdBy })
      .from(entries)
      .where(and(eq(entries.id, request.entryId), eq(entries.groupId, group.id)));
    if (!entry) return undefined;
    return {
      targetId: entry.id,
      photoKind: null,
      groupId: group.id,
      reportedUserId: await existingUserId(db, entry.createdBy),
      snapshot: { title: entry.title },
    };
  }
  if (request.kind === 'member') {
    const [member] = await db
      .select()
      .from(members)
      .where(and(eq(members.id, request.memberId), eq(members.groupId, group.id)));
    if (!member) return undefined;
    return {
      targetId: member.id,
      photoKind: null,
      groupId: group.id,
      reportedUserId: member.userId,
      snapshot: { displayName: member.displayName },
    };
  }
  const [owner] = await db.select({ userId: members.userId }).from(members).where(eq(members.id, group.ownerMemberId));
  return {
    targetId: group.id,
    photoKind: null,
    groupId: group.id,
    reportedUserId: owner?.userId ?? null,
    snapshot: { name: group.name, emoji: group.emoji },
  };
}

/** Reporting a photo, an entry, a member or a group (#220), mounted at `/reports`. */
export const reportRoutes = ({ db, requireUser }: { db: Db; requireUser: MiddlewareHandler<AuthEnv> }) =>
  new Hono<AuthEnv>().use(requireUser).post('/', zValidator('json', ContentReportRequest), async (c) => {
    const reporterId = c.get('user').id;
    const request = c.req.valid('json');
    const target = await visibleTarget(db, request, reporterId);
    if (!target) return c.json(notFound, 404);
    // One open report per reporter and target; repeating it changes nothing.
    const [open] = await db
      .select({ id: contentReports.id })
      .from(contentReports)
      .where(
        and(
          eq(contentReports.targetKind, request.kind),
          eq(contentReports.targetId, target.targetId),
          eq(contentReports.reporterId, reporterId),
          isNull(contentReports.resolvedAt),
        ),
      );
    if (!open) {
      await db.insert(contentReports).values({
        targetKind: request.kind,
        ...target,
        reporterId,
        reason: request.reason,
        details: request.details,
      });
    }
    return c.json({ reported: true as const }, 201);
  });

/** Kinds of history changes whose `before`/`after` hold an entry. */
const ENTRY_CHANGE_KINDS = ['entry.create', 'entry.edit', 'entry.delete', 'entry.restore'] as const;
/** Kinds of history changes whose `before`/`after` hold a member name. */
const MEMBER_NAME_CHANGE_KINDS = ['member.add', 'member.join', 'member.rename'] as const;

/** `column` with its string field `key` replaced by `value`; other snapshots unchanged. */
const withField = (column: typeof changes.before | typeof changes.after, key: string, value: string) =>
  sql`case when jsonb_typeof(${column} -> ${key}::text) = 'string' then jsonb_set(${column}, array[${key}::text], to_jsonb(${value}::text)) else ${column} end`;

/** The admin panel API, mounted at `/admin`. */
export const adminRoutes = ({
  db,
  requireUser,
  requireAdmin,
  adminEmails,
  storage,
}: {
  db: Db;
  requireUser: MiddlewareHandler<AuthEnv>;
  requireAdmin: MiddlewareHandler<AuthEnv>;
  /** `ADMIN_EMAILS`: admins cannot be blocked (#165). */
  adminEmails: readonly string[];
  storage: ObjectStorage | undefined;
}) => {
  const reporter = alias(user, 'reporter');
  const reported = alias(user, 'reported');
  /** Closes the open reports of one target. */
  const closeReports = (
    tx: Tx,
    target: { kind: ReportTargetKind; id: string } | { reportId: string },
    resolution: 'removed' | 'dismissed',
    adminEmail: string,
  ) =>
    tx
      .update(contentReports)
      .set({ resolvedAt: new Date(), resolution, resolvedBy: adminEmail })
      .where(
        and(
          'reportId' in target
            ? eq(contentReports.id, target.reportId)
            : and(eq(contentReports.targetKind, target.kind), eq(contentReports.targetId, target.id)),
          isNull(contentReports.resolvedAt),
        ),
      )
      .returning({ id: contentReports.id });

  /** The current state of the reported targets, by kind (null in each map = gone). */
  const currentTargets = async (rows: { targetKind: ReportTargetKind; targetId: string }[]) => {
    const ids = (kind: ReportTargetKind) => [...new Set(rows.filter((r) => r.targetKind === kind).map((r) => r.targetId))];
    const [photoIds, entryIds, memberIds, groupIds] = [ids('photo'), ids('entry'), ids('member'), ids('group')];
    const [photoRows, entryRows, memberRows, groupRows] = await Promise.all([
      photoIds.length ? db.select().from(photos).where(inArray(photos.id, photoIds)) : [],
      entryIds.length
        ? db
            .select({ id: entries.id, kind: entries.kind, title: entries.title, deletedAt: entries.deletedAt })
            .from(entries)
            .where(inArray(entries.id, entryIds))
        : [],
      memberIds.length
        ? db.select({ id: members.id, displayName: members.displayName }).from(members).where(inArray(members.id, memberIds))
        : [],
      groupIds.length
        ? db.select({ id: groups.id, name: groups.name, emoji: groups.emoji }).from(groups).where(inArray(groups.id, groupIds))
        : [],
    ]);
    return {
      photos: new Map(photoRows.map((r) => [r.id, r])),
      entries: new Map(entryRows.map((r) => [r.id, r])),
      members: new Map(memberRows.map((r) => [r.id, r])),
      groups: new Map(groupRows.map((r) => [r.id, r])),
    };
  };

  return (
    new Hono<AuthEnv>()
      .use(requireUser)
      .use(requireAdmin)
      // Every mutating route below writes `admin_actions` in its transaction (#166).
      /**
       * Open reports, oldest first. `target` by `kind` (#220): `snapshot` is the reported text at
       * report time, `current` what is there now (null once removed); a photo's `current.url` is
       * short-lived. `photo` is the photo target as before #220 (null for other kinds), for older
       * app builds.
       */
      .get('/reports', async (c) => {
        const rows = await db
          .select({
            report: contentReports,
            reporter: { id: reporter.id, email: reporter.email },
            reported: { id: reported.id, email: reported.email, name: reported.name },
            blockedAt: accountBlocks.blockedAt,
          })
          .from(contentReports)
          .leftJoin(reporter, eq(reporter.id, contentReports.reporterId))
          .leftJoin(reported, eq(reported.id, contentReports.reportedUserId))
          .leftJoin(accountBlocks, eq(accountBlocks.email, normalizedEmailOf(reported.email)))
          .where(isNull(contentReports.resolvedAt))
          .orderBy(asc(contentReports.createdAt));
        const current = await currentTargets(rows.map((r) => r.report));
        const photoTarget = async (r: (typeof rows)[number]['report']) => {
          const photo = current.photos.get(r.targetId);
          return {
            kind: 'photo' as const,
            id: r.targetId,
            groupId: r.groupId,
            photoKind: photo?.kind ?? r.photoKind,
            snapshot: null,
            current: photo
              ? {
                  entryId: photo.entryId,
                  url: storage ? await storage.signedReadUrl(photo.objectKey, { expiresInSeconds: READ_URL_SECONDS }) : null,
                }
              : null,
          };
        };
        const target = async (r: (typeof rows)[number]['report']) => {
          switch (r.targetKind) {
            case 'photo':
              return photoTarget(r);
            case 'entry': {
              const entry = current.entries.get(r.targetId);
              return {
                kind: 'entry' as const,
                id: r.targetId,
                groupId: r.groupId,
                snapshot: r.snapshot as { title: string | null } | null,
                current: entry ? { entryKind: entry.kind, title: entry.title, deleted: entry.deletedAt !== null } : null,
              };
            }
            case 'member': {
              const member = current.members.get(r.targetId);
              return {
                kind: 'member' as const,
                id: r.targetId,
                groupId: r.groupId,
                snapshot: r.snapshot as { displayName: string | null } | null,
                current: member ? { displayName: member.displayName } : null,
              };
            }
            case 'group': {
              const group = current.groups.get(r.targetId);
              return {
                kind: 'group' as const,
                id: r.targetId,
                groupId: r.groupId,
                snapshot: r.snapshot as { name: string; emoji: string } | null,
                current: group ? { name: group.name, emoji: group.emoji } : null,
              };
            }
          }
        };
        const reports = await Promise.all(
          rows.map(async (r) => {
            const t = await target(r.report);
            return {
              id: r.report.id,
              reason: r.report.reason,
              details: r.report.details,
              createdAt: r.report.createdAt.toISOString(),
              target: t,
              photo:
                t.kind === 'photo' && t.current
                  ? { id: t.id, kind: t.photoKind ?? 'receipt', groupId: t.groupId, entryId: t.current.entryId, url: t.current.url }
                  : null,
              reporter: r.reporter,
              reportedUser: r.reported ? { ...r.reported, blocked: r.blockedAt !== null } : null,
            };
          }),
        );
        return c.json({ reports }, 200);
      })
      /** Closes a report without action. */
      .post('/reports/:reportId/dismiss', async (c) => {
        const reportId = c.req.param('reportId');
        if (!Id.safeParse(reportId).success) return c.json(notFound, 404);
        const adminEmail = c.get('user').email;
        const dismissed = await db.transaction(async (tx) => {
          const closed = await closeReports(tx, { reportId }, 'dismissed', adminEmail);
          if (closed.length === 0) return false;
          await recordAdminAction(tx, { adminEmail, action: 'report.dismiss', targetId: reportId });
          return true;
        });
        if (!dismissed) return c.json(notFound, 404);
        return c.json({ dismissed: true as const }, 200);
      })
      /**
       * Removes a photo (bucket object + row) and closes its open reports. An avatar removed
       * after a report is recorded (`avatarRemovals`) so the app can say so. If the transaction
       * fails after the bucket delete, the row stays without its object, as before #166.
       */
      .delete('/photos/:photoId', async (c) => {
        const photoId = c.req.param('photoId');
        if (!Id.safeParse(photoId).success) return c.json(notFound, 404);
        const [photo] = await db.select().from(photos).where(eq(photos.id, photoId));
        if (!photo) return c.json(notFound, 404);
        const adminEmail = c.get('user').email;
        await db.transaction(async (tx) => {
          await deletePhotos(tx, storage, [photo]);
          const closed = await closeReports(tx, { kind: 'photo', id: photoId }, 'removed', adminEmail);
          if (photo.kind === 'avatar' && photo.uploadedBy && closed.length > 0) {
            await tx
              .insert(avatarRemovals)
              .values({ userId: photo.uploadedBy })
              .onConflictDoUpdate({ target: avatarRemovals.userId, set: { removedAt: new Date() } });
          }
          await recordAdminAction(tx, {
            adminEmail,
            action: 'photo.delete',
            targetId: photoId,
            details: {
              kind: photo.kind,
              uploadedBy: photo.uploadedBy,
              groupId: photo.groupId,
              entryId: photo.entryId,
              closedReports: closed.map((r) => r.id),
            },
          });
        });
        return c.json({ removed: true as const }, 200);
      })
      /**
       * Redacts an entry's title (#220, ADR-0032): it becomes "—" (`REDACTED_TEXT`), also in the
       * entry's change history, so no undo brings it back. `version` + 1 so delta sync carries it.
       * Closes the entry's open reports. Not undoable. 400 `nothing_to_redact` for a settlement (no title).
       */
      .post('/entries/:entryId/redact', async (c) => {
        const entryId = c.req.param('entryId');
        if (!Id.safeParse(entryId).success) return c.json(notFound, 404);
        const [entry] = await db.select().from(entries).where(eq(entries.id, entryId));
        if (!entry) return c.json(notFound, 404);
        if (entry.kind === 'settlement') return c.json({ error: 'nothing_to_redact' as const }, 400);
        const adminEmail = c.get('user').email;
        await db.transaction(async (tx) => {
          await tx
            .update(entries)
            .set({ title: REDACTED_TEXT, version: sql`${entries.version} + 1` })
            .where(eq(entries.id, entryId));
          await tx
            .update(changes)
            .set({ before: withField(changes.before, 'title', REDACTED_TEXT), after: withField(changes.after, 'title', REDACTED_TEXT) })
            .where(and(eq(changes.groupId, entry.groupId), eq(changes.targetId, entryId), inArray(changes.kind, [...ENTRY_CHANGE_KINDS])));
          const closed = await closeReports(tx, { kind: 'entry', id: entryId }, 'removed', adminEmail);
          await recordAdminAction(tx, {
            adminEmail,
            action: 'entry.redact',
            targetId: entryId,
            details: { groupId: entry.groupId, closedReports: closed.map((r) => r.id) },
          });
        });
        return c.json({ redacted: true as const }, 200);
      })
      /**
       * Redacts a member's name (#220, ADR-0032): it becomes "—" (`REDACTED_TEXT`), also in its
       * change history and on its claims. Not the "Deleted user" marker (`null`, ADR-0019): the
       * account was not deleted. Closes the member's open reports.
       * Not undoable; members can name a member without an account again.
       */
      .post('/members/:memberId/redact', async (c) => {
        const memberId = c.req.param('memberId');
        if (!Id.safeParse(memberId).success) return c.json(notFound, 404);
        const [member] = await db.select().from(members).where(eq(members.id, memberId));
        if (!member) return c.json(notFound, 404);
        const adminEmail = c.get('user').email;
        await db.transaction(async (tx) => {
          await tx.update(members).set({ displayName: REDACTED_TEXT }).where(eq(members.id, memberId));
          await tx
            .update(changes)
            .set({
              before: withField(changes.before, 'displayName', REDACTED_TEXT),
              after: withField(changes.after, 'displayName', REDACTED_TEXT),
            })
            .where(
              and(eq(changes.groupId, member.groupId), eq(changes.targetId, memberId), inArray(changes.kind, [...MEMBER_NAME_CHANGE_KINDS])),
            );
          await tx.update(claims).set({ claimerName: REDACTED_TEXT }).where(eq(claims.memberId, memberId));
          const closed = await closeReports(tx, { kind: 'member', id: memberId }, 'removed', adminEmail);
          await recordAdminAction(tx, {
            adminEmail,
            action: 'member.redact',
            targetId: memberId,
            details: { groupId: member.groupId, userId: member.userId, closedReports: closed.map((r) => r.id) },
          });
        });
        return c.json({ redacted: true as const }, 200);
      })
      /**
       * Redacts a group's name and emoji (#220, ADR-0032): the name becomes "—", the emoji the
       * default one, also in the group's `group.create` change. Closes the group's open reports.
       * Not undoable.
       */
      .post('/groups/:groupId/redact', async (c) => {
        const groupId = c.req.param('groupId');
        if (!Id.safeParse(groupId).success) return c.json(notFound, 404);
        const [group] = await db.select({ id: groups.id }).from(groups).where(eq(groups.id, groupId));
        if (!group) return c.json(notFound, 404);
        const adminEmail = c.get('user').email;
        await db.transaction(async (tx) => {
          await tx.update(groups).set({ name: REDACTED_TEXT, emoji: DEFAULT_GROUP_EMOJI }).where(eq(groups.id, groupId));
          await tx
            .update(changes)
            .set({ after: sql`jsonb_build_object('name', ${REDACTED_TEXT}::text, 'emoji', ${DEFAULT_GROUP_EMOJI}::text)` })
            .where(and(eq(changes.groupId, groupId), eq(changes.kind, 'group.create')));
          const closed = await closeReports(tx, { kind: 'group', id: groupId }, 'removed', adminEmail);
          await recordAdminAction(tx, {
            adminEmail,
            action: 'group.redact',
            targetId: groupId,
            details: { closedReports: closed.map((r) => r.id) },
          });
        });
        return c.json({ redacted: true as const }, 200);
      })
      /**
       * Blocked accounts (to unblock them). A block whose email has no account (deleted) is
       * not listed; it shows again once someone signs in with that email (#160).
       */
      .get('/users/blocked', async (c) => {
        const rows = await db
          .select({
            id: user.id,
            email: user.email,
            name: user.name,
            reason: accountBlocks.reason,
            blockedBy: accountBlocks.blockedBy,
            blockedAt: accountBlocks.blockedAt,
          })
          .from(accountBlocks)
          .innerJoin(user, eq(normalizedEmailOf(user.email), accountBlocks.email))
          .orderBy(asc(accountBlocks.blockedAt));
        return c.json({ blocked: rows.map((r) => ({ ...r, blockedAt: r.blockedAt.toISOString() })) }, 200);
      })
      /**
       * Blocks an account: its sessions end; signing in again leads only to account deletion (#48).
       * 400 for yourself and for another admin (#165): a blocked admin could not unblock themselves.
       */
      .post('/users/:userId/block', zValidator('json', AccountBlockRequest), async (c) => {
        const userId = c.req.param('userId');
        if (!Id.safeParse(userId).success) return c.json(notFound, 404);
        const admin = c.get('user');
        if (userId === admin.id) return c.json({ error: 'cannot_block_self' as const }, 400);
        const [target] = await db.select({ id: user.id, email: user.email }).from(user).where(eq(user.id, userId));
        if (!target) return c.json(notFound, 404);
        if (isAdminEmail(adminEmails, target.email)) return c.json({ error: 'cannot_block_admin' as const }, 400);
        const { reason } = c.req.valid('json');
        const email = normalizeEmail(target.email);
        await db.transaction(async (tx) => {
          await tx
            .insert(accountBlocks)
            .values({ email, reason, blockedBy: admin.email })
            .onConflictDoUpdate({ target: accountBlocks.email, set: { reason, blockedBy: admin.email, blockedAt: new Date() } });
          // Push tokens go with the sessions (FK cascade).
          await tx.delete(session).where(eq(session.userId, userId));
          await recordAdminAction(tx, { adminEmail: admin.email, action: 'user.block', targetId: userId, details: { email, reason } });
        });
        return c.json({ blocked: true as const }, 200);
      })
      /**
       * Unblocks an account (its email); its sessions get normal access on the next request.
       * An unknown account is not blocked either: 200. The log keeps the removed block (#166).
       */
      .delete('/users/:userId/block', async (c) => {
        const userId = c.req.param('userId');
        if (!Id.safeParse(userId).success) return c.json(notFound, 404);
        const adminEmail = c.get('user').email;
        await db.transaction(async (tx) => {
          const [target] = await tx.select({ email: user.email }).from(user).where(eq(user.id, userId));
          const email = target ? normalizeEmail(target.email) : null;
          const [removed] = email
            ? await tx.delete(accountBlocks).where(eq(accountBlocks.email, email)).returning()
            : [];
          await recordAdminAction(tx, {
            adminEmail,
            action: 'user.unblock',
            targetId: userId,
            details: {
              email,
              block: removed
                ? { reason: removed.reason, blockedBy: removed.blockedBy, blockedAt: removed.blockedAt.toISOString() }
                : null,
            },
          });
        });
        return c.json({ blocked: false as const }, 200);
      })
      /**
       * The admin action log (#185, ADR-0030), newest first, `limit` entries per page. `nextCursor`
       * (an entry id, null on the last page) pages to older entries; ties on `createdAt` are broken
       * by id, compared in the database so no precision is lost. Filters: `targetId`, `action`,
       * `adminEmail`. `targetUser` is the account a user action is about, null for photos, reports
       * and deleted accounts. Read-only: no route updates or deletes the log.
       */
      .get('/actions', zValidator('query', AdminActionsQuery), async (c) => {
        const { cursor, limit = ADMIN_LOG_DEFAULT_LIMIT, targetId, action, adminEmail } = c.req.valid('query');
        const rows = await db
          .select({ entry: adminActions, targetUser: { email: user.email, name: user.name } })
          .from(adminActions)
          .leftJoin(user, eq(user.id, adminActions.targetId))
          .where(
            and(
              cursor === undefined
                ? undefined
                : sql`(${adminActions.createdAt}, ${adminActions.id}) < (select a.created_at, a.id from ${adminActions} a where a.id = ${cursor})`,
              targetId === undefined ? undefined : eq(adminActions.targetId, targetId),
              action === undefined ? undefined : eq(adminActions.action, action),
              adminEmail === undefined ? undefined : eq(normalizedEmailOf(adminActions.adminEmail), normalizeEmail(adminEmail)),
            ),
          )
          .orderBy(desc(adminActions.createdAt), desc(adminActions.id))
          .limit(limit + 1);
        const page = rows.slice(0, limit);
        const last = page.at(-1);
        return c.json(
          {
            actions: page.map(({ entry, targetUser }) => ({
              id: entry.id,
              adminEmail: entry.adminEmail,
              action: entry.action,
              targetId: entry.targetId,
              targetUser,
              details: entry.details,
              createdAt: entry.createdAt.toISOString(),
            })),
            nextCursor: rows.length > limit && last ? last.entry.id : null,
          },
          200,
        );
      })
      /** Ad-free users (to revoke): every `ad_free` grant, expired ones as `active: false`. */
      .get('/users/ad-free', async (c) => c.json({ adFree: await adminEntitlements(db, 'ad_free').list(new Date()) }, 200))
      /** Grants ad-free to a User by email (yourself too); a repeated grant replaces the earlier one. */
      .post('/users/ad-free', zValidator('json', EntitlementGrantRequest), async (c) => {
        const { email, expiresAt: iso } = c.req.valid('json');
        const expiresAt = iso === null ? null : new Date(iso);
        if (!isGrantActive({ expiresAt }, new Date())) return c.json({ error: 'expires_in_past' as const }, 400);
        const adminEmail = c.get('user').email;
        const granted = await db.transaction(async (tx) => {
          const done = await adminEntitlements(tx, 'ad_free').grant({ email, expiresAt, grantedBy: adminEmail });
          if (done) {
            await recordAdminAction(tx, {
              adminEmail,
              action: 'entitlement.grant',
              targetId: done.userId,
              details: { entitlement: 'ad_free', email, expiresAt: expiresAt?.toISOString() ?? null },
            });
          }
          return done;
        });
        if (!granted) return c.json(notFound, 404);
        return c.json({ adFree: true as const, userId: granted.userId }, 200);
      })
      /** Revokes the admin grant; `adFree` tells whether another source (a purchase) keeps it. */
      .delete('/users/:userId/ad-free', async (c) => {
        const userId = c.req.param('userId');
        if (!Id.safeParse(userId).success) return c.json(notFound, 404);
        const adminEmail = c.get('user').email;
        const adFree = await db.transaction(async (tx) => {
          const { stillActive, revoked } = await adminEntitlements(tx, 'ad_free').revoke(userId, new Date());
          await recordAdminAction(tx, {
            adminEmail,
            action: 'entitlement.revoke',
            targetId: userId,
            details: {
              entitlement: 'ad_free',
              grant: revoked
                ? { grantedBy: revoked.grantedBy, grantedAt: revoked.grantedAt.toISOString(), expiresAt: revoked.expiresAt?.toISOString() ?? null }
                : null,
            },
          });
          return stillActive;
        });
        return c.json({ adFree }, 200);
      })
  );
};
