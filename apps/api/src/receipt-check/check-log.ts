import { NOT_A_RECEIPT } from '@split-pay/shared';
import { and, asc, count, eq, gt, isNull, lt, or, sql } from 'drizzle-orm';
import type { Db } from '../db/client';
import { contentReports, photos, receiptChecks } from '../db/schema';
import type { TokenUsage } from '../ovh-ai/token-usage';

const MINUTE_MS = 60 * 1000;
const DAY_MS = 24 * 60 * MINUTE_MS;
/** Photos added longer ago are never checked, e.g. those from before the check was turned on. */
const CHECK_WINDOW_MS = DAY_MS;
export const MAX_ATTEMPTS = 3;
const RETRY_AFTER_MS = 5 * MINUTE_MS;
/** Photos checked in one run of the job; the rest waits for the next one. */
const BATCH = 20;
/** An answer usually comes within seconds; afterwards the app stops waiting for it. */
const ANSWER_EXPECTED_MS = 2 * MINUTE_MS;
const USAGE_DAYS = 30;
const RETENTION_MONTHS = 12;

type PhotoRow = typeof photos.$inferSelect;
const before = (now: Date, ms: number) => new Date(now.getTime() - ms);

const canRetry = (now: Date) =>
  and(
    isNull(receiptChecks.outcome),
    lt(receiptChecks.attempts, MAX_ATTEMPTS),
    lt(receiptChecks.lastAttemptAt, before(now, RETRY_AFTER_MS)),
  )!;

/** Receipts attached to an entry and still to be checked, oldest first. */
export async function photosToCheck(db: Db, now: Date): Promise<PhotoRow[]> {
  const rows = await db
    .select({ photo: photos })
    .from(photos)
    .leftJoin(receiptChecks, eq(receiptChecks.photoId, photos.id))
    .where(
      and(
        eq(photos.kind, 'receipt'),
        gt(photos.attachedAt, before(now, CHECK_WINDOW_MS)),
        or(isNull(receiptChecks.id), canRetry(now)),
      ),
    )
    .orderBy(asc(photos.attachedAt))
    .limit(BATCH);
  return rows.map((row) => row.photo);
}

/** Starts an attempt at checking a photo; `null` when another API instance has just started one. */
export async function startCheck(db: Db, photoId: string, now: Date) {
  const [started] = await db
    .insert(receiptChecks)
    .values({ photoId, createdAt: now, lastAttemptAt: now })
    .onConflictDoUpdate({
      target: receiptChecks.photoId,
      set: { attempts: sql`${receiptChecks.attempts} + 1`, lastAttemptAt: now },
      setWhere: canRetry(now),
    })
    .returning({ id: receiptChecks.id, attempts: receiptChecks.attempts });
  return started ?? null;
}

/** Saves the result of an attempt; `null` leaves the photo to be tried again. */
export async function finishCheck(
  db: Pick<Db, 'update'>,
  checkId: string,
  outcome: 'receipt' | 'not_receipt' | 'failed' | null,
  usage: TokenUsage | undefined,
): Promise<void> {
  await db
    .update(receiptChecks)
    .set({
      outcome,
      ...(usage && {
        model: usage.model,
        inputTokens: sql`${receiptChecks.inputTokens} + ${usage.inputTokens}`,
        outputTokens: sql`${receiptChecks.outputTokens} + ${usage.outputTokens}`,
      }),
    })
    .where(eq(receiptChecks.id, checkId));
}

/** Files a report to the admins that the photo isn't a receipt, unless the photo is gone meanwhile. */
export async function reportNotAReceipt(db: Db, checkId: string, photoId: string, usage: TokenUsage | undefined): Promise<void> {
  await db.transaction(async (tx) => {
    await finishCheck(tx, checkId, 'not_receipt', usage);
    const [photo] = await tx.select().from(photos).where(eq(photos.id, photoId)).for('update');
    if (!photo) return;
    await tx.insert(contentReports).values({
      targetKind: 'photo',
      targetId: photo.id,
      photoKind: photo.kind,
      groupId: photo.groupId,
      reportedUserId: photo.uploadedBy,
      reason: NOT_A_RECEIPT,
      details: '',
    });
  });
}

export type ReceiptCheckState = 'pending' | 'under_review' | null;

/**
 * Where the check of the photos `userId` added to a group stands, by photo id:
 * an answer is expected any moment, or an admin is to decide. Only for the
 * person who added the photo: nobody else is told.
 */
export async function checkStatesOfMyReceipts(
  db: Db,
  receipts: { groupId: string; userId: string },
  now: Date,
): Promise<Map<string, ReceiptCheckState>> {
  const rows = await db
    .select({ photoId: photos.id, reportId: contentReports.id })
    .from(photos)
    .leftJoin(receiptChecks, eq(receiptChecks.photoId, photos.id))
    .leftJoin(
      contentReports,
      and(
        eq(contentReports.targetKind, 'photo'),
        eq(contentReports.targetId, photos.id),
        eq(contentReports.reason, NOT_A_RECEIPT),
        isNull(contentReports.resolvedAt),
      ),
    )
    .where(
      and(
        eq(photos.kind, 'receipt'),
        eq(photos.groupId, receipts.groupId),
        eq(photos.uploadedBy, receipts.userId),
        or(
          sql`${contentReports.id} is not null`,
          and(isNull(receiptChecks.outcome), gt(photos.attachedAt, before(now, ANSWER_EXPECTED_MS))),
        ),
      ),
    );
  return new Map(rows.map((row) => [row.photoId, row.reportId ? 'under_review' : 'pending']));
}

const usageSums = {
  checks: count(),
  flagged: sql<number>`count(*) filter (where ${receiptChecks.outcome} = 'not_receipt')`.mapWith(Number),
  failed: sql<number>`count(*) filter (where ${receiptChecks.outcome} = 'failed')`.mapWith(Number),
  inputTokens: sql<number>`coalesce(sum(${receiptChecks.inputTokens}), 0)`.mapWith(Number),
  outputTokens: sql<number>`coalesce(sum(${receiptChecks.outputTokens}), 0)`.mapWith(Number),
};

/** What the receipt check has used, for the admin panel. */
export async function checkUsage(db: Db, now: Date) {
  const since = (ms: number) => db.select(usageSums).from(receiptChecks).where(gt(receiptChecks.createdAt, before(now, ms)));
  const [[last24Hours], [last30Days]] = await Promise.all([since(DAY_MS), since(USAGE_DAYS * DAY_MS)]);
  return { last24Hours: last24Hours!, last30Days: last30Days! };
}

/** Deletes checks older than 12 months. */
export async function runCheckRetention(db: Db, now: Date): Promise<void> {
  const cutoff = new Date(now);
  cutoff.setUTCMonth(cutoff.getUTCMonth() - RETENTION_MONTHS);
  await db.delete(receiptChecks).where(lt(receiptChecks.createdAt, cutoff));
}
