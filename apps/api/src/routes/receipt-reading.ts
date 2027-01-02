import { zValidator } from '@hono/zod-validator';
import { type FeatureFlags, Id, mayUseFeature, type ReceiptReading, ReceiptReadingRequest } from '@split-pay/shared';
import { and, eq, isNotNull, or } from 'drizzle-orm';
import { Hono } from 'hono';
import { z } from 'zod';
import type { Db } from '../db/client';
import { photos } from '../db/schema';
import { entitlementsOf } from '../entitlements';
import type { AuthEnv } from '../middleware/require-user';
import type { ReadingLimits } from '../receipt-reading/reading-limits';
import { finishReading, startReading } from '../receipt-reading/reading-log';
import type { TokenUsage } from '../ovh-ai/token-usage';
import { type ReceiptReader, UnreadableReceiptError } from '../receipt-reading/receipt-reader';
import type { ObjectStorage } from '../storage/object-storage';
import { findMyGroup } from './group-access';

const PhotoParam = z.object({ photoId: Id });

export interface ReceiptReadingDeps {
  db: Db;
  storage: ObjectStorage | undefined;
  /** Reading is off when omitted: the route answers 503. */
  receiptReader: ReceiptReader | undefined;
  readingLimits: ReadingLimits;
  /** Whether reading needs premium access (ADR-0037). */
  flags: Pick<FeatureFlags, 'premium'>;
  /** A failed reading, for error reporting. */
  onReadingError?: ((error: unknown) => void) | undefined;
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
export const receiptReadingRoutes = ({ db, storage, receiptReader, readingLimits, flags, onReadingError }: ReceiptReadingDeps) =>
  /**
   * Proposes the lines of a receipt. Nothing is saved: the app assigns them and
   * stores a split. 503 `receipt_reading_unavailable` (not configured); 402
   * `premium_required`; 404 no such
   * receipt for me; 429 `daily_reading_limit` (mine) or `total_reading_limit`
   * (everyone's); 422 `receipt_unreadable`; 502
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
      const entitlements = await entitlementsOf(db, userId, new Date());
      if (!mayUseFeature('receipt_reading', { flags, entitlements })) return c.json({ error: 'premium_required' as const }, 402);
      const key = await readableReceiptKey(db, {
        groupId: group.id,
        photoId: c.req.valid('param').photoId,
        userId,
      });
      const jpeg = key === null ? null : await storage.readObject(key);
      if (!jpeg) return c.json({ error: 'not_found' as const }, 404);
      const started = await startReading(db, userId, readingLimits);
      if (!started.allowed) {
        const error = started.reachedLimit === 'total' ? ('total_reading_limit' as const) : ('daily_reading_limit' as const);
        return c.json({ error, limit: readingLimits[started.reachedLimit] }, 429);
      }
      let usage: TokenUsage | undefined;
      try {
        const reading = await receiptReader.read({ jpeg }, c.req.valid('json'), (used) => {
          usage = used;
        });
        await finishReading(db, started.id, 'read', usage);
        return c.json<ReceiptReading, 200>(reading, 200);
      } catch (error) {
        const unreadable = error instanceof UnreadableReceiptError;
        await finishReading(db, started.id, unreadable ? 'unreadable' : 'failed', usage);
        if (unreadable) return c.json({ error: 'receipt_unreadable' as const }, 422);
        console.error('[receipt-reading] failed', error);
        onReadingError?.(error);
        return c.json({ error: 'receipt_reading_failed' as const }, 502);
      }
    },
  );
