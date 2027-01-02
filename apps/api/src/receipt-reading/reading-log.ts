import type { Id } from '@split-pay/shared';
import { and, count, desc, eq, gt, isNotNull, lt, sql } from 'drizzle-orm';
import { startDailyJob } from '../daily-job';
import type { Db } from '../db/client';
import { receiptReadings, user } from '../db/schema';
import type { TokenUsage } from '../ovh-ai/token-usage';
import type { ReadingLimits } from './reading-limits';

const DAY_MS = 24 * 60 * 60 * 1000;
/** Days of usage the admin panel shows; afterwards a reading is no longer linked to its account. */
export const USAGE_DAYS = 30;
const USAGE_RETENTION_MONTHS = 12;
const TOP_ACCOUNTS = 10;

const daysBefore = (now: Date, days: number) => new Date(now.getTime() - days * DAY_MS);

export type StartedReading =
  | { allowed: true; id: Id }
  | { allowed: false; reachedLimit: keyof ReadingLimits };

/** Counts a reading towards the daily limits before it is made, under a lock so parallel requests can't slip past them. */
export async function startReading(db: Db, userId: Id, limits: ReadingLimits): Promise<StartedReading> {
  return db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext('receipt-readings'))`);
    const [today] = await tx
      .select({
        total: count(),
        byAccount: sql<number>`count(*) filter (where ${receiptReadings.requestedBy} = ${userId})`.mapWith(Number),
      })
      .from(receiptReadings)
      .where(gt(receiptReadings.requestedAt, daysBefore(new Date(), 1)));
    if ((today?.byAccount ?? 0) >= limits.perAccount) return { allowed: false, reachedLimit: 'perAccount' };
    if ((today?.total ?? 0) >= limits.total) return { allowed: false, reachedLimit: 'total' };
    const [started] = await tx.insert(receiptReadings).values({ requestedBy: userId }).returning({ id: receiptReadings.id });
    return { allowed: true, id: started!.id };
  });
}

export async function finishReading(
  db: Db,
  id: Id,
  outcome: 'read' | 'unreadable' | 'failed',
  usage: TokenUsage | undefined,
): Promise<void> {
  await db
    .update(receiptReadings)
    .set({ outcome, ...usage })
    .where(eq(receiptReadings.id, id));
}

const usageSums = {
  readings: count(),
  failed: sql<number>`count(*) filter (where ${receiptReadings.outcome} = 'failed')`.mapWith(Number),
  inputTokens: sql<number>`coalesce(sum(${receiptReadings.inputTokens}), 0)`.mapWith(Number),
  outputTokens: sql<number>`coalesce(sum(${receiptReadings.outputTokens}), 0)`.mapWith(Number),
};

/** What receipt reading has used: the last 24 hours (the limits' window), and the last 30 days by day, model and account. */
export async function readingUsage(db: Db, now: Date) {
  const inPeriod = gt(receiptReadings.requestedAt, daysBefore(now, USAGE_DAYS));
  const day = sql<string>`to_char(${receiptReadings.requestedAt} at time zone 'UTC', 'YYYY-MM-DD')`;
  const [[last24Hours], [last30Days], days, models, accounts] = await Promise.all([
    db.select(usageSums).from(receiptReadings).where(gt(receiptReadings.requestedAt, daysBefore(now, 1))),
    db.select(usageSums).from(receiptReadings).where(inPeriod),
    db.select({ date: day, ...usageSums }).from(receiptReadings).where(inPeriod).groupBy(sql`1`).orderBy(sql`1 desc`),
    db
      .select({ model: receiptReadings.model, ...usageSums })
      .from(receiptReadings)
      .where(and(inPeriod, isNotNull(receiptReadings.model)))
      .groupBy(receiptReadings.model)
      .orderBy(desc(count())),
    db
      .select({ userId: user.id, email: user.email, ...usageSums })
      .from(receiptReadings)
      .innerJoin(user, eq(user.id, receiptReadings.requestedBy))
      .where(inPeriod)
      .groupBy(user.id, user.email)
      .orderBy(desc(count()), user.email)
      .limit(TOP_ACCOUNTS),
  ]);
  return { last24Hours: last24Hours!, last30Days: last30Days!, days, models, accounts };
}

/** Forgets who asked for readings older than 30 days and deletes those older than 12 months. */
export async function runReadingRetention(db: Db, now: Date): Promise<void> {
  const cutoff = new Date(now);
  cutoff.setUTCMonth(cutoff.getUTCMonth() - USAGE_RETENTION_MONTHS);
  await db.delete(receiptReadings).where(lt(receiptReadings.requestedAt, cutoff));
  await db
    .update(receiptReadings)
    .set({ requestedBy: null })
    .where(and(isNotNull(receiptReadings.requestedBy), lt(receiptReadings.requestedAt, daysBefore(now, USAGE_DAYS))));
}

/** Runs `runReadingRetention` shortly after start and then once a day. */
export const startReadingRetentionJob = ({ db, onError }: { db: Db; onError?: (error: unknown) => void }) =>
  startDailyJob({
    label: '[receipt-reading] usage retention',
    run: () => runReadingRetention(db, new Date()),
    ...(onError ? { onError } : {}),
  });
