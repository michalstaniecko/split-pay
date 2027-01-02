import { randomUUID } from 'node:crypto';
import { zValidator } from '@hono/zod-validator';
import {
  AvatarUpdate,
  Id,
  PHOTO_LIMITS,
  PhotoUploadRequest,
  ReceiptUploadRequest,
  type UploadedPhotoProblem,
  uploadedPhotoProblem,
} from '@split-pay/shared';
import { and, count, eq, gt, inArray, isNotNull, isNull, sql } from 'drizzle-orm';
import { type Context, Hono, type MiddlewareHandler } from 'hono';
import { z } from 'zod';
import type { Db } from '../db/client';
import { avatarRemovals, contentReports, entries, members, type PhotoKind, photos } from '../db/schema';
import type { AuthEnv } from '../middleware/require-user';
import type { ObjectStorage, PresignedUpload } from '../storage/object-storage';
import { checkStatesOfMyReceipts } from '../receipt-check/check-log';
import { findMyGroup } from './group-access';

/**
 * Photos (ADR-0006, ADR-0020, SPEC "Photos"): receipt photos of entries and
 * user avatars in a private bucket. The API signs uploads (presigned PUT: the
 * phone sends the bytes straight to the bucket) and short-lived read URLs,
 * enforces the limits and decides who may see what:
 * - a receipt: members of its group (never the public web view);
 * - an avatar: its user and everyone sharing a group with them.
 * Routes answer 503 `storage_unavailable` when no bucket is configured.
 *
 * A PUT URL can't limit the size, so every upload is checked (`checkUpload`:
 * HEAD on the object) before it can be used — a receipt when the phone
 * completes the upload, while the expense form is still open; an avatar when
 * it is set. A bad object is deleted with its row and the phone uploads
 * again. Only verified receipts can be attached to an entry (`attachReceipt`).
 *
 * For #27 (reporting/admin): a photo is a `photos` row (`kind`, `uploadedBy`,
 * `groupId`/`entryId` for receipts); remove one with `deletePhotos`, which
 * deletes the object and the row. A removed receipt simply stops being
 * listed (the entry keeps its `receiptPhotoId`).
 */

/** How long a signed read URL works. The app refetches before it runs out. */
export const READ_URL_SECONDS = 10 * 60;
/** How long an upload URL works. */
const UPLOAD_URL_SECONDS = 10 * 60;
const DAY_MS = 24 * 60 * 60 * 1000;

type PhotoRow = typeof photos.$inferSelect;
/** A database handle or an open transaction. */
type Tx = Pick<Db, 'select' | 'insert' | 'update' | 'delete' | 'execute'>;

const storageUnavailable = { error: 'storage_unavailable' as const };
const PhotoParam = z.object({ photoId: Id });

const objectKey = (kind: PhotoKind, scopeId: Id, photoId: Id) =>
  `${kind === 'receipt' ? 'receipts' : 'avatars'}/${scopeId}/${photoId}.jpg`;

type IssueResult =
  | { status: 'issued'; photoId: Id; upload: PresignedUpload; expiresAt: string }
  | { status: 'too_large' | 'entry_limit' | 'daily_limit' };

/**
 * Checks the limits and records a photo row for an upload URL. The limits
 * are counted under a per-user advisory lock so parallel requests can't
 * slip past them.
 */
async function issueUpload(
  db: Db,
  storage: ObjectStorage,
  request: { size: number; userId: Id } & ({ kind: 'avatar' } | { kind: 'receipt'; groupId: Id; entryId: Id }),
): Promise<IssueResult> {
  if (request.size > PHOTO_LIMITS.maxBytes) return { status: 'too_large' };
  const now = new Date();
  const photoId = randomUUID();
  const key = objectKey(request.kind, request.kind === 'receipt' ? request.groupId : request.userId, photoId);

  const recorded = await db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`photos:${request.userId}`}))`);
    const [today] = await tx
      .select({ n: count() })
      .from(photos)
      .where(and(eq(photos.uploadedBy, request.userId), gt(photos.createdAt, new Date(now.getTime() - DAY_MS))));
    if ((today?.n ?? 0) >= PHOTO_LIMITS.maxUploadsPerDay) return 'daily_limit' as const;
    if (request.kind === 'receipt') {
      const [forEntry] = await tx
        .select({ n: count() })
        .from(photos)
        .where(and(eq(photos.entryId, request.entryId), eq(photos.kind, 'receipt')));
      if ((forEntry?.n ?? 0) >= PHOTO_LIMITS.maxUploadsPerEntry) return 'entry_limit' as const;
    }
    await tx.insert(photos).values({
      id: photoId,
      kind: request.kind,
      objectKey: key,
      uploadedBy: request.userId,
      groupId: request.kind === 'receipt' ? request.groupId : null,
      entryId: request.kind === 'receipt' ? request.entryId : null,
      createdAt: now,
    });
    return 'ok' as const;
  });
  if (recorded !== 'ok') return { status: recorded };

  const upload = await storage.presignUpload(key, { contentType: 'image/jpeg', expiresInSeconds: UPLOAD_URL_SECONDS });
  return {
    status: 'issued',
    photoId,
    upload,
    expiresAt: new Date(now.getTime() + UPLOAD_URL_SECONDS * 1000).toISOString(),
  };
}

function issueResponse(c: Context<AuthEnv>, result: IssueResult) {
  switch (result.status) {
    case 'issued':
      return c.json({ photoId: result.photoId, upload: result.upload, expiresAt: result.expiresAt }, 201);
    case 'too_large':
      return c.json({ error: 'photo_too_large' as const, limit: PHOTO_LIMITS.maxBytes }, 413);
    case 'entry_limit':
      return c.json({ error: 'too_many_photos_for_entry' as const, limit: PHOTO_LIMITS.maxUploadsPerEntry }, 429);
    case 'daily_limit':
      return c.json({ error: 'daily_photo_limit' as const, limit: PHOTO_LIMITS.maxUploadsPerDay }, 429);
  }
}

type CheckResult = { status: 'verified'; row: PhotoRow } | { status: UploadedPhotoProblem };

/**
 * Checks an uploaded object once (HEAD): it must exist, be a JPEG and fit the
 * size limit. A good one is marked verified; a bad one is deleted together
 * with its row, so the phone uploads the photo again.
 */
async function checkUpload(db: Db, storage: ObjectStorage, row: PhotoRow): Promise<CheckResult> {
  if (row.verifiedAt) return { status: 'verified', row };
  const problem = uploadedPhotoProblem(await storage.inspectObject(row.objectKey));
  if (problem) {
    await deletePhotos(db, storage, [row]);
    return { status: problem };
  }
  const [verified] = await db.update(photos).set({ verifiedAt: new Date() }).where(eq(photos.id, row.id)).returning();
  // Removed meanwhile (e.g. by a moderator): nothing left to use.
  return verified ? { status: 'verified', row: verified } : { status: 'invalid' };
}

/**
 * Finds my upload (`photoId` of `kind`, uploaded by `userId`; a receipt also
 * into `groupId`) and checks it (`checkUpload`). `not_found` when there is no
 * such upload of mine.
 */
async function findAndCheckUpload(
  db: Db,
  storage: ObjectStorage,
  upload: { photoId: Id; userId: Id } & ({ kind: 'avatar' } | { kind: 'receipt'; groupId: Id }),
): Promise<CheckResult | { status: 'not_found' }> {
  const [row] = await db
    .select()
    .from(photos)
    .where(
      and(
        eq(photos.id, upload.photoId),
        eq(photos.uploadedBy, upload.userId),
        eq(photos.kind, upload.kind),
        upload.kind === 'receipt' ? eq(photos.groupId, upload.groupId) : undefined,
      ),
    );
  if (!row) return { status: 'not_found' };
  return checkUpload(db, storage, row);
}

/** 404 for an upload `findAndCheckUpload` didn't find, 422 for one it refused. */
function refusedUpload(c: Context<AuthEnv>, status: 'not_found' | UploadedPhotoProblem) {
  switch (status) {
    case 'not_found':
      return c.json({ error: 'not_found' as const }, 404);
    case 'too_large':
      return c.json({ error: 'photo_too_large' as const, limit: PHOTO_LIMITS.maxBytes }, 422);
    case 'invalid':
      return c.json({ error: 'photo_upload_invalid' as const }, 422);
  }
}

const readExpiry = () => new Date(Date.now() + READ_URL_SECONDS * 1000).toISOString();
export const readUrl = (storage: ObjectStorage, key: string) =>
  storage.signedReadUrl(key, { expiresInSeconds: READ_URL_SECONDS });

/**
 * Marks a receipt photo as used by an entry of `groupId`. False when the id
 * is not a verified receipt uploaded into this group (an upload never
 * completed counts as missing) — the entry is then invalid. Called by
 * `createEntry` / `editEntry` inside their transaction.
 */
export async function attachReceipt(tx: Pick<Db, 'update'>, groupId: Id, photoId: Id): Promise<boolean> {
  const rows = await tx
    .update(photos)
    .set({ attachedAt: sql`coalesce(${photos.attachedAt}, now())` })
    .where(
      and(
        eq(photos.id, photoId),
        eq(photos.groupId, groupId),
        eq(photos.kind, 'receipt'),
        isNotNull(photos.verifiedAt),
      ),
    )
    .returning({ id: photos.id });
  return rows.length > 0;
}

/**
 * Deletes photos: objects first, then rows — if the bucket refuses, the rows
 * stay and the retention job tries again. Without storage only rows go.
 */
export async function deletePhotos(db: Tx, storage: ObjectStorage | undefined, rows: readonly PhotoRow[]) {
  if (rows.length === 0) return;
  await storage?.deleteObjects(rows.map((r) => r.objectKey));
  await db.delete(photos).where(
    inArray(
      photos.id,
      rows.map((r) => r.id),
    ),
  );
}

/**
 * Receipt photos of a group, mounted at `/groups/:groupId/receipts` (inside
 * the groups sub-app: signed in, archived groups read-only).
 */
export const receiptRoutes = ({
  db,
  storage,
  receiptCheck,
}: {
  db: Db;
  storage: ObjectStorage | undefined;
  /** Whether new receipts are checked (ADR-0038). */
  receiptCheck: boolean;
}) =>
  new Hono<AuthEnv>()
    /**
     * Read URLs of the receipts of the group's live entries (thumbnails, entry detail), and the
     * entries whose receipt an admin removed after a report (`removedByReport`, #220). `check`, only
     * on photos I added (ADR-0038): `pending` = the result is expected any moment, `under_review` =
     * it doesn't look like a receipt and an admin is to decide.
     */
    .get('/', async (c) => {
      const userId = c.get('user').id;
      const group = await findMyGroup(db, c.req.param('groupId'), userId);
      if (!group) return c.json({ error: 'not_found' as const }, 404);
      if (!storage) return c.json(storageUnavailable, 503);
      const rows = await db
        .select({ photoId: photos.id, entryId: entries.id, key: photos.objectKey })
        .from(entries)
        .innerJoin(photos, and(eq(photos.id, entries.receiptPhotoId), eq(photos.groupId, group.id)))
        .where(and(eq(entries.groupId, group.id), isNull(entries.deletedAt)));
      const removed = await db
        .selectDistinct({ entryId: entries.id })
        .from(entries)
        .innerJoin(
          contentReports,
          and(
            eq(contentReports.targetKind, 'photo'),
            eq(contentReports.targetId, entries.receiptPhotoId),
            eq(contentReports.resolution, 'removed'),
          ),
        )
        .where(and(eq(entries.groupId, group.id), isNull(entries.deletedAt)));
      const checks = await checkStatesOfMyReceipts(db, { groupId: group.id, userId }, new Date());
      const checkOf = (photoId: string) => {
        const state = checks.get(photoId) ?? null;
        return state === 'pending' && !receiptCheck ? null : state;
      };
      const expiresAt = readExpiry();
      const receipts = await Promise.all(
        rows.map(async (r) => ({
          photoId: r.photoId,
          entryId: r.entryId,
          url: await readUrl(storage, r.key),
          check: checkOf(r.photoId),
        })),
      );
      return c.json({ receipts, removedByReport: removed.map((r) => r.entryId), expiresAt }, 200);
    })
    /**
     * An upload URL for a receipt of entry `entryId` (which may not exist
     * yet): PUT the file to it, then complete the upload. 201; 413
     * `photo_too_large`; 429 `too_many_photos_for_entry` /
     * `daily_photo_limit`; 404 non-member; 409 archived group.
     */
    .post('/uploads', zValidator('json', ReceiptUploadRequest), async (c) => {
      const userId = c.get('user').id;
      const group = await findMyGroup(db, c.req.param('groupId'), userId);
      if (!group) return c.json({ error: 'not_found' as const }, 404);
      if (!storage) return c.json(storageUnavailable, 503);
      const { size, entryId } = c.req.valid('json');
      return issueResponse(c, await issueUpload(db, storage, { kind: 'receipt', size, userId, groupId: group.id, entryId }));
    })
    /**
     * Completes my receipt upload once the file is in the bucket: the API
     * checks the object, and only then can an entry use the photo. 200
     * (also when already completed); 422 `photo_too_large` /
     * `photo_upload_invalid` (the object is deleted — upload again); 404 not
     * my upload into this group.
     */
    .post('/uploads/:photoId/complete', zValidator('param', PhotoParam), async (c) => {
      const userId = c.get('user').id;
      const group = await findMyGroup(db, c.req.param('groupId'), userId);
      if (!group) return c.json({ error: 'not_found' as const }, 404);
      if (!storage) return c.json(storageUnavailable, 503);
      const checked = await findAndCheckUpload(db, storage, {
        kind: 'receipt',
        photoId: c.req.valid('param').photoId,
        userId,
        groupId: group.id,
      });
      if (checked.status !== 'verified') return refusedUpload(c, checked.status);
      return c.json({ photoId: checked.row.id }, 200);
    });

/**
 * Avatars of a group's members (`/groups/:groupId/avatars`), for everyone in the group, and the
 * members whose avatar an admin removed after a report (`removedByReport`, #220).
 */
export const groupAvatarRoutes = ({ db, storage }: { db: Db; storage: ObjectStorage | undefined }) =>
  new Hono<AuthEnv>().get('/', async (c) => {
    const group = await findMyGroup(db, c.req.param('groupId'), c.get('user').id);
    if (!group) return c.json({ error: 'not_found' as const }, 404);
    if (!storage) return c.json(storageUnavailable, 503);
    const rows = await db
      .select({ memberId: members.id, photoId: photos.id, key: photos.objectKey })
      .from(members)
      .innerJoin(
        photos,
        and(eq(photos.uploadedBy, members.userId), eq(photos.kind, 'avatar'), isNotNull(photos.attachedAt)),
      )
      .where(eq(members.groupId, group.id));
    const removed = await db
      .select({ memberId: members.id })
      .from(members)
      .innerJoin(avatarRemovals, eq(avatarRemovals.userId, members.userId))
      .where(eq(members.groupId, group.id));
    const expiresAt = readExpiry();
    const avatars = await Promise.all(
      rows.map(async (r) => ({ memberId: r.memberId, photoId: r.photoId, url: await readUrl(storage, r.key) })),
    );
    return c.json({ avatars, removedByReport: removed.map((r) => r.memberId), expiresAt }, 200);
  });

/** The current avatar of a user (at most one attached avatar photo). */
async function currentAvatars(db: Tx, userId: Id) {
  return db
    .select()
    .from(photos)
    .where(and(eq(photos.uploadedBy, userId), eq(photos.kind, 'avatar'), isNotNull(photos.attachedAt)));
}

/**
 * My avatar (Profile), mounted at `/me/avatar`. `removedByReport`: an admin removed my last
 * avatar after a report (#220); setting or removing one myself clears it.
 */
export const myAvatarRoutes = ({
  db,
  requireUser,
  storage,
}: {
  db: Db;
  requireUser: MiddlewareHandler<AuthEnv>;
  storage: ObjectStorage | undefined;
}) => {
  const avatarDto = async (s: ObjectStorage, row: PhotoRow | undefined) =>
    row ? { photoId: row.id, url: await readUrl(s, row.objectKey), expiresAt: readExpiry() } : null;

  return (
    new Hono<AuthEnv>()
      .use(requireUser)
      .get('/', async (c) => {
        if (!storage) return c.json(storageUnavailable, 503);
        const userId = c.get('user').id;
        const [row] = await currentAvatars(db, userId);
        const [removal] = await db.select().from(avatarRemovals).where(eq(avatarRemovals.userId, userId));
        return c.json({ avatar: await avatarDto(storage, row), removedByReport: removal !== undefined }, 200);
      })
      /** An upload URL for a new avatar; set it with `PUT /me/avatar` after uploading. */
      .post('/uploads', zValidator('json', PhotoUploadRequest), async (c) => {
        if (!storage) return c.json(storageUnavailable, 503);
        const { size } = c.req.valid('json');
        return issueResponse(c, await issueUpload(db, storage, { kind: 'avatar', size, userId: c.get('user').id }));
      })
      /**
       * Makes an uploaded photo my avatar once the API has checked the object;
       * the previous one is deleted. 404 for someone else's photo; 422
       * `photo_too_large` / `photo_upload_invalid` (the object is deleted —
       * upload again).
       */
      .put('/', zValidator('json', AvatarUpdate), async (c) => {
        if (!storage) return c.json(storageUnavailable, 503);
        const userId = c.get('user').id;
        const { photoId } = c.req.valid('json');
        const checked = await findAndCheckUpload(db, storage, { kind: 'avatar', photoId, userId });
        if (checked.status !== 'verified') return refusedUpload(c, checked.status);
        const [row] = await db
          .update(photos)
          .set({ attachedAt: new Date() })
          .where(and(eq(photos.id, photoId), eq(photos.uploadedBy, userId), eq(photos.kind, 'avatar')))
          .returning();
        if (!row) return c.json({ error: 'not_found' as const }, 404);
        const previous = (await currentAvatars(db, userId)).filter((p) => p.id !== row.id);
        await deletePhotos(db, storage, previous);
        await db.delete(avatarRemovals).where(eq(avatarRemovals.userId, userId));
        return c.json({ avatar: await avatarDto(storage, row), removedByReport: false }, 200);
      })
      /** Removes my avatar (members show the initial again). */
      .delete('/', async (c) => {
        if (!storage) return c.json(storageUnavailable, 503);
        const userId = c.get('user').id;
        await deletePhotos(db, storage, await currentAvatars(db, userId));
        await db.delete(avatarRemovals).where(eq(avatarRemovals.userId, userId));
        return c.json({ avatar: null, removedByReport: false }, 200);
      })
  );
};

/** Avatar photos of an account, for `deleteAccount` (ADR-0010: personal data goes). */
export async function avatarPhotosOf(db: Tx, userId: Id) {
  return db
    .select()
    .from(photos)
    .where(and(eq(photos.uploadedBy, userId), eq(photos.kind, 'avatar')));
}
