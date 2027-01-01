import { zValidator } from '@hono/zod-validator';
import { Id, RECEIPT_READING_LIMITS, type ReceiptReading, ReceiptReadingRequest } from '@split-pay/shared';
import { and, count, eq, isNotNull, lte, or, sql } from 'drizzle-orm';
import { Hono } from 'hono';
import { z } from 'zod';
import type { Db } from '../db/client';
import { photos, receiptReadings } from '../db/schema';
import type { AuthEnv } from '../middleware/require-user';
import { type ReceiptReader, UnreadableReceiptError } from '../receipt-reading/receipt-reader';
import type { ObjectStorage } from '../storage/object-storage';
import { findMyGroup } from './group-access';

const DAY_MS = 24 * 60 * 60 * 1000;
const PhotoParam = z.object({ photoId: Id });

export interface ReceiptReadingDeps {
  db: Db;
  storage: ObjectStorage | undefined;
  /** Reading is off when omitted: the route answers 503. */
  receiptReader: ReceiptReader | undefined;
  /** A failed reading, for error reporting. */
  onReadingError?: ((error: unknown) => void) | undefined;
}

/** Counts a reading towards the user's daily limit, under a per-user lock so parallel requests can't slip past it. */
async function takeDailyReading(db: Db, userId: Id): Promise<boolean> {
  return db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`receipt-readings:${userId}`}))`);
    const windowStart = new Date(Date.now() - DAY_MS);
    await tx
      .delete(receiptReadings)
      .where(and(eq(receiptReadings.requestedBy, userId), lte(receiptReadings.requestedAt, windowStart)));
    const [today] = await tx
      .select({ n: count() })
      .from(receiptReadings)
      .where(eq(receiptReadings.requestedBy, userId));
    if ((today?.n ?? 0) >= RECEIPT_READING_LIMITS.maxPerDay) return false;
    await tx.insert(receiptReadings).values({ requestedBy: userId });
    return true;
  });
}

/** The object key of a receipt in the group: one of an entry, or my own upload not attached to one yet. */
async function readableReceiptKey(db: Db, receipt: { groupId: Id; photoId: Id; userId: Id }): Promise<string | null> {
  const [row] = await db
    .select({ key: photos.objectKey })
    .from(photos)
    .where(
      and(
        eq(photos.id, receipt.photoId),
        eq(photos.groupId, receipt.groupId),
        eq(photos.kind, 'receipt'),
        isNotNull(photos.verifiedAt),
        or(isNotNull(photos.attachedAt), eq(photos.uploadedBy, receipt.userId)),
      ),
    );
  return row?.key ?? null;
}

/** Receipt reading (ADR-0036), mounted next to the receipt photos at `/groups/:groupId/receipts`. */
export const receiptReadingRoutes = ({ db, storage, receiptReader, onReadingError }: ReceiptReadingDeps) =>
  /**
   * Proposes the lines of a receipt. Nothing is saved: the app assigns them and
   * stores a split. 503 `receipt_reading_unavailable` (not configured); 404 no such
   * receipt for me; 429 `daily_reading_limit`; 422 `receipt_unreadable`; 502
   * `receipt_reading_failed` (the provider).
   */
  new Hono<AuthEnv>().post(
    '/:photoId/reading',
    zValidator('param', PhotoParam),
    zValidator('json', ReceiptReadingRequest),
    async (c) => {
      const userId = c.get('user').id;
      const group = await findMyGroup(db, c.req.param('groupId'), userId);
      if (!group) return c.json({ error: 'not_found' as const }, 404);
      if (!storage || !receiptReader) return c.json({ error: 'receipt_reading_unavailable' as const }, 503);
      const key = await readableReceiptKey(db, {
        groupId: group.id,
        photoId: c.req.valid('param').photoId,
        userId,
      });
      const jpeg = key === null ? null : await storage.readObject(key);
      if (!jpeg) return c.json({ error: 'not_found' as const }, 404);
      if (!(await takeDailyReading(db, userId))) {
        return c.json({ error: 'daily_reading_limit' as const, limit: RECEIPT_READING_LIMITS.maxPerDay }, 429);
      }
      try {
        const reading = await receiptReader.read({ jpeg }, c.req.valid('json'));
        return c.json<ReceiptReading, 200>(reading, 200);
      } catch (error) {
        if (error instanceof UnreadableReceiptError) return c.json({ error: 'receipt_unreadable' as const }, 422);
        console.error('[receipt-reading] failed', error);
        onReadingError?.(error);
        return c.json({ error: 'receipt_reading_failed' as const }, 502);
      }
    },
  );
