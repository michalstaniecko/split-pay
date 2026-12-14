import { lt } from 'drizzle-orm';
import { startDailyJob } from './daily-job';
import type { Db } from './db/client';
import { adminActions } from './db/schema';

/** How long the admin action log keeps an entry (#180, ADR-0030). */
export const ADMIN_ACTION_RETENTION_MONTHS = 12;

/** Entries created before this moment are due for deletion: 12 calendar months before `now` (UTC). */
export function adminActionRetentionCutoff(now: Date): Date {
  const cutoff = new Date(now);
  cutoff.setUTCMonth(cutoff.getUTCMonth() - ADMIN_ACTION_RETENTION_MONTHS);
  return cutoff;
}

/**
 * Deletes admin action log entries older than `ADMIN_ACTION_RETENTION_MONTHS`
 * (#180, ADR-0030). The only path that deletes from the log; the API itself
 * never updates or deletes an entry. Returns how many entries were deleted.
 */
export async function runAdminActionRetention(db: Db, now: Date): Promise<number> {
  const deleted = await db
    .delete(adminActions)
    .where(lt(adminActions.createdAt, adminActionRetentionCutoff(now)))
    .returning({ id: adminActions.id });
  return deleted.length;
}

/** Runs `runAdminActionRetention` shortly after start and then once a day. */
export function startAdminActionRetentionJob(options: {
  db: Db;
  intervalMs?: number;
  log?: (message: string, error?: unknown) => void;
  onError?: (error: unknown) => void;
}): () => void {
  const { db, log = console.log, ...rest } = options;
  return startDailyJob({
    ...rest,
    log,
    label: '[admin] action log retention',
    run: async () => {
      const deleted = await runAdminActionRetention(db, new Date());
      if (deleted > 0) log(`[admin] action log retention deleted ${deleted} entr${deleted === 1 ? 'y' : 'ies'}`);
    },
  });
}
