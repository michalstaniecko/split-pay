import { Hono, type MiddlewareHandler } from 'hono';
import type { Db } from '../db/client';
import type { AuthEnv } from '../middleware/require-user';
import type { ReadingLimits } from '../receipt-reading/reading-limits';
import { readingUsage } from '../receipt-reading/reading-log';

/** AI usage in the admin panel (ADR-0036), mounted at `/admin/ai-usage`: readings and tokens against the daily limits. */
export const adminAiUsageRoutes = ({
  db,
  requireUser,
  requireAdmin,
  enabled,
  limits,
}: {
  db: Db;
  requireUser: MiddlewareHandler<AuthEnv>;
  requireAdmin: MiddlewareHandler<AuthEnv>;
  /** Whether this API can read receipts at all. */
  enabled: boolean;
  limits: ReadingLimits;
}) =>
  new Hono<AuthEnv>()
    .use(requireUser)
    .use(requireAdmin)
    .get('/', async (c) => c.json({ enabled, limits, ...(await readingUsage(db, new Date())) }, 200));
