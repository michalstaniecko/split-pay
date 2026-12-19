import { zValidator } from '@hono/zod-validator';
import { AccountBlockRequest, AdFreeGrantRequest, Id, isGrantActive, PhotoReportRequest } from '@split-pay/shared';
import { and, asc, desc, eq, isNull, sql } from 'drizzle-orm';
import { type AnyPgColumn, alias } from 'drizzle-orm/pg-core';
import { Hono, type MiddlewareHandler } from 'hono';
import { z } from 'zod';
import type { Db } from '../db/client';
import {
  ADMIN_ACTION_KINDS,
  accountBlocks,
  type AdminActionKind,
  adminActions,
  members,
  contentReports,
  photos,
  session,
  user,
} from '../db/schema';
import { adFreeEntitlements } from '../entitlements';
import { isAdminEmail } from '../middleware/require-admin';
import type { AuthEnv } from '../middleware/require-user';
import type { ObjectStorage } from '../storage/object-storage';
import { findMyGroup } from './group-access';
import { deletePhotos, READ_URL_SECONDS } from './photos';

/**
 * Content reporting and moderation (#27, DSA; SPEC "Photos").
 * - `POST /reports`: anyone signed in reports a photo they can see — a
 *   receipt of their group, the avatar of someone sharing a group with them.
 *   Anything else is 404 (existence not revealed); the answer carries
 *   nothing beyond "reported", so a report grants no access.
 * - `/admin/*`: app-wide admins (ADMIN_EMAILS allowlist, no group roles —
 *   ADR-0008) review open reports, remove photos, dismiss reports,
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
  /** The user, photo or report acted on. */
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

/** Reporting a photo, mounted at `/reports`. */
export const reportRoutes = ({ db, requireUser }: { db: Db; requireUser: MiddlewareHandler<AuthEnv> }) =>
  new Hono<AuthEnv>().use(requireUser).post('/', zValidator('json', PhotoReportRequest), async (c) => {
    const reporterId = c.get('user').id;
    const { photoId, reason, details } = c.req.valid('json');
    const photo = await visiblePhoto(db, photoId, reporterId);
    if (!photo) return c.json(notFound, 404);
    // One open report per reporter and photo; repeating it changes nothing.
    const [open] = await db
      .select({ id: contentReports.id })
      .from(contentReports)
      .where(and(eq(contentReports.targetId, photoId), eq(contentReports.reporterId, reporterId), isNull(contentReports.resolvedAt)));
    if (!open) {
      await db.insert(contentReports).values({
        kind: photo.kind,
        targetId: photoId,
        reportedUserId: photo.uploadedBy,
        reporterId,
        reason,
        details,
      });
    }
    return c.json({ reported: true as const }, 201);
  });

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
  const closeReports = (tx: Tx, where: ReturnType<typeof and>, resolution: 'removed' | 'dismissed', adminEmail: string) =>
    tx
      .update(contentReports)
      .set({ resolvedAt: new Date(), resolution, resolvedBy: adminEmail })
      .where(and(where, isNull(contentReports.resolvedAt)))
      .returning({ id: contentReports.id });

  return (
    new Hono<AuthEnv>()
      .use(requireUser)
      .use(requireAdmin)
      // Every mutating route below writes `admin_actions` in its transaction (#166).
      /** Open reports, oldest first, with a short-lived URL of the photo (null once removed). */
      .get('/reports', async (c) => {
        const rows = await db
          .select({
            report: contentReports,
            photo: photos,
            reporter: { id: reporter.id, email: reporter.email },
            reported: { id: reported.id, email: reported.email, name: reported.name },
            blockedAt: accountBlocks.blockedAt,
          })
          .from(contentReports)
          .leftJoin(photos, eq(photos.id, contentReports.targetId))
          .leftJoin(reporter, eq(reporter.id, contentReports.reporterId))
          .leftJoin(reported, eq(reported.id, contentReports.reportedUserId))
          .leftJoin(accountBlocks, eq(accountBlocks.email, normalizedEmailOf(reported.email)))
          .where(isNull(contentReports.resolvedAt))
          .orderBy(asc(contentReports.createdAt));
        const reports = await Promise.all(
          rows.map(async (r) => ({
            id: r.report.id,
            reason: r.report.reason,
            details: r.report.details,
            createdAt: r.report.createdAt.toISOString(),
            photo: r.photo
              ? {
                  id: r.photo.id,
                  kind: r.photo.kind,
                  groupId: r.photo.groupId,
                  entryId: r.photo.entryId,
                  url: storage
                    ? await storage.signedReadUrl(r.photo.objectKey, { expiresInSeconds: READ_URL_SECONDS })
                    : null,
                }
              : null,
            reporter: r.reporter,
            reportedUser: r.reported ? { ...r.reported, blocked: r.blockedAt !== null } : null,
          })),
        );
        return c.json({ reports }, 200);
      })
      /** Closes a report without action. */
      .post('/reports/:reportId/dismiss', async (c) => {
        const reportId = c.req.param('reportId');
        if (!Id.safeParse(reportId).success) return c.json(notFound, 404);
        const adminEmail = c.get('user').email;
        const dismissed = await db.transaction(async (tx) => {
          const closed = await closeReports(tx, eq(contentReports.id, reportId), 'dismissed', adminEmail);
          if (closed.length === 0) return false;
          await recordAdminAction(tx, { adminEmail, action: 'report.dismiss', targetId: reportId });
          return true;
        });
        if (!dismissed) return c.json(notFound, 404);
        return c.json({ dismissed: true as const }, 200);
      })
      /**
       * Removes a photo (bucket object + row) and closes its open reports. If the transaction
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
          const closed = await closeReports(tx, eq(contentReports.targetId, photoId), 'removed', adminEmail);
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
      .get('/users/ad-free', async (c) => c.json({ adFree: await adFreeEntitlements(db).list(new Date()) }, 200))
      /** Grants ad-free to a User by email (yourself too); a repeated grant replaces the earlier one. */
      .post('/users/ad-free', zValidator('json', AdFreeGrantRequest), async (c) => {
        const { email, expiresAt: iso } = c.req.valid('json');
        const expiresAt = iso === null ? null : new Date(iso);
        if (!isGrantActive({ expiresAt }, new Date())) return c.json({ error: 'expires_in_past' as const }, 400);
        const adminEmail = c.get('user').email;
        const granted = await db.transaction(async (tx) => {
          const done = await adFreeEntitlements(tx).grant({ email, expiresAt, grantedBy: adminEmail });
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
          const { adFree, revoked } = await adFreeEntitlements(tx).revoke(userId, new Date());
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
          return adFree;
        });
        return c.json({ adFree }, 200);
      })
  );
};
