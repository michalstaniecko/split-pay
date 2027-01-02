import { Hono, type MiddlewareHandler } from 'hono';
import type { Db } from '../db/client';
import type { AuthEnv } from '../middleware/require-user';
import { checkUsage } from '../receipt-check/check-log';
import type { ReadingLimits } from '../receipt-reading/reading-limits';
import { readingUsage } from '../receipt-reading/reading-log';

/**
 * AI usage in the admin panel, mounted at `/admin/ai-usage`: receipt readings and their tokens against
 * the daily limits (ADR-0036), and receipt checks, which have no limit of their own (ADR-0037).
 */
export const adminAiUsageRoutes = ({
  db,
  requireUser,
  requireAdmin,
  enabled,
  limits,
  receiptCheck,
}: {
  db: Db;
  requireUser: MiddlewareHandler<AuthEnv>;
  requireAdmin: MiddlewareHandler<AuthEnv>;
  /** Whether this API can read receipts at all. */
  enabled: boolean;
  limits: ReadingLimits;
  /** Whether new receipt photos are checked. */
  receiptCheck: boolean;
}) =>
  new Hono<AuthEnv>()
    .use(requireUser)
    .use(requireAdmin)
    .get('/', async (c) => {
      const now = new Date();
      const [readings, checks] = await Promise.all([readingUsage(db, now), checkUsage(db, now)]);
      return c.json({ enabled, limits, ...readings, receiptChecks: { enabled: receiptCheck, ...checks } }, 200);
    });
