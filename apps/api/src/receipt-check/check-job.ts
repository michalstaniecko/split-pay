import { startDailyJob } from '../daily-job';
import type { Db } from '../db/client';
import type { TokenUsage } from '../ovh-ai/token-usage';
import type { ObjectStorage } from '../storage/object-storage';
import { finishCheck, MAX_ATTEMPTS, photosToCheck, reportNotAReceipt, runCheckRetention, startCheck } from './check-log';
import type { ReceiptChecker } from './receipt-checker';

export interface ReceiptCheckDeps {
  db: Db;
  storage: ObjectStorage;
  checker: ReceiptChecker;
}

/**
 * One run of the receipt check (ADR-0037): looks at receipts newly attached to
 * an entry and reports those that aren't receipts to the admins. The photo stays
 * visible whatever the result. A failure ends the run with its error, so an
 * outage of the provider costs one attempt of one photo per run, not of all.
 */
export async function runReceiptChecks({ db, storage, checker }: ReceiptCheckDeps, now: Date = new Date()): Promise<void> {
  for (const photo of await photosToCheck(db, now)) {
    const check = await startCheck(db, photo.id, now);
    if (!check) continue;
    let usage: TokenUsage | undefined;
    try {
      const jpeg = await storage.readObject(photo.objectKey);
      if (!jpeg) throw new Error('A receipt photo to check is missing from the bucket');
      const showsReceipt = await checker.showsReceipt(jpeg, (used) => {
        usage = used;
      });
      if (showsReceipt) await finishCheck(db, check.id, 'receipt', usage);
      else await reportNotAReceipt(db, check.id, photo.id, usage);
    } catch (error) {
      await finishCheck(db, check.id, check.attempts >= MAX_ATTEMPTS ? 'failed' : null, usage);
      throw error;
    }
  }
}

/** Runs `runReceiptChecks` every `intervalMs`, one run at a time (started by `index.ts` only). */
export function startReceiptCheckJob({
  intervalMs = 5_000,
  onError,
  ...deps
}: ReceiptCheckDeps & { intervalMs?: number; onError?: (error: unknown) => void }): () => void {
  let running = false;
  const run = async () => {
    if (running) return;
    running = true;
    try {
      await runReceiptChecks(deps);
    } catch (error) {
      console.error('[receipt-check] failed', error);
      onError?.(error);
    } finally {
      running = false;
    }
  };
  const timer = setInterval(run, intervalMs);
  timer.unref();
  return () => clearInterval(timer);
}

/** Runs `runCheckRetention` shortly after start and then once a day. */
export const startCheckRetentionJob = ({ db, onError }: { db: Db; onError?: (error: unknown) => void }) =>
  startDailyJob({
    label: '[receipt-check] retention',
    run: () => runCheckRetention(db, new Date()),
    ...(onError ? { onError } : {}),
  });
