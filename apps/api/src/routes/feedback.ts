import { zValidator } from '@hono/zod-validator';
import { FEEDBACK_MAX_PER_DAY, FeedbackIssueRequest, FeedbackRequest, Id } from '@split-pay/shared';
import { and, asc, count, eq, gt, isNull, sql } from 'drizzle-orm';
import { Hono, type MiddlewareHandler } from 'hono';
import type { Db } from '../db/client';
import { feedback, user } from '../db/schema';
import { feedbackIssue } from '../feedback/feedback-issue';
import type { IssueTracker } from '../feedback/issue-tracker';
import type { ClientVersionEnv } from '../middleware/client-version';
import type { AuthEnv } from '../middleware/require-user';
import { recordAdminAction } from './moderation';

const DAY_MS = 24 * 60 * 60 * 1000;
const notFound = { error: 'not_found' as const };

/** Sending feedback about the app, mounted at `/feedback`. 429 `daily_feedback_limit` over `FEEDBACK_MAX_PER_DAY`. */
export const feedbackRoutes = ({ db, requireUser }: { db: Db; requireUser: MiddlewareHandler<AuthEnv> }) =>
  new Hono<AuthEnv & ClientVersionEnv>().use(requireUser).post('/', zValidator('json', FeedbackRequest), async (c) => {
    const authorId = c.get('user').id;
    const client = c.get('clientVersion');
    const build = client.kind === 'app' ? { platform: client.platform, appVersion: client.version } : {};
    const received = await db.transaction(async (tx) => {
      // Parallel requests must not slip past the limit.
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`feedback:${authorId}`}))`);
      const [today] = await tx
        .select({ n: count() })
        .from(feedback)
        .where(and(eq(feedback.authorId, authorId), gt(feedback.createdAt, new Date(Date.now() - DAY_MS))));
      if ((today?.n ?? 0) >= FEEDBACK_MAX_PER_DAY) return false;
      await tx.insert(feedback).values({ authorId, ...c.req.valid('json'), ...build });
      return true;
    });
    if (!received) return c.json({ error: 'daily_feedback_limit' as const, limit: FEEDBACK_MAX_PER_DAY }, 429);
    return c.json({ received: true as const }, 201);
  });

export interface AdminFeedbackDeps {
  db: Db;
  requireUser: MiddlewareHandler<AuthEnv>;
  requireAdmin: MiddlewareHandler<AuthEnv>;
  /** Sending to GitHub answers 503 when omitted. */
  issueTracker: IssueTracker | undefined;
  onIssueError?: ((error: unknown) => void) | undefined;
}

/** Feedback in the admin panel, mounted at `/admin/feedback`. Nothing reaches GitHub until an admin sends it. */
export const adminFeedbackRoutes = ({ db, requireUser, requireAdmin, issueTracker, onIssueError }: AdminFeedbackDeps) => {
  const isOpen = (id: string) => and(eq(feedback.id, id), isNull(feedback.resolvedAt));

  return new Hono<AuthEnv>()
    .use(requireUser)
    .use(requireAdmin)
    /** Open feedback, oldest first. `canSendToGitHub`: whether the API has a GitHub token. */
    .get('/', async (c) => {
      const rows = await db
        .select({ item: feedback, authorEmail: user.email })
        .from(feedback)
        .innerJoin(user, eq(user.id, feedback.authorId))
        .where(isNull(feedback.resolvedAt))
        .orderBy(asc(feedback.createdAt), asc(feedback.id));
      return c.json(
        {
          canSendToGitHub: issueTracker !== undefined,
          feedback: rows.map(({ item, authorEmail }) => ({
            id: item.id,
            kind: item.kind,
            message: item.message,
            platform: item.platform,
            appVersion: item.appVersion,
            createdAt: item.createdAt.toISOString(),
            authorEmail,
          })),
        },
        200,
      );
    })
    /**
     * Creates a GitHub issue with the title and body the admin approved, and closes the
     * feedback. 404 when it is not open; 503 `github_not_configured`; 502 `github_failed`,
     * which leaves it open.
     */
    .post('/:feedbackId/issue', zValidator('json', FeedbackIssueRequest), async (c) => {
      const feedbackId = c.req.param('feedbackId');
      if (!Id.safeParse(feedbackId).success) return c.json(notFound, 404);
      if (!issueTracker) return c.json({ error: 'github_not_configured' as const }, 503);
      const adminEmail = c.get('user').email;
      const outcome = await db.transaction(async (tx) => {
        // The row stays locked while GitHub answers, so a second request cannot create a second issue.
        const [item] = await tx.select().from(feedback).where(isOpen(feedbackId)).for('update');
        if (!item) return 'not_found' as const;
        const issue = await issueTracker.createIssue(feedbackIssue(c.req.valid('json'), item)).catch((error: unknown) => {
          console.error('[feedback] GitHub issue failed', error);
          onIssueError?.(error);
          return null;
        });
        if (!issue) return 'github_failed' as const;
        await tx
          .update(feedback)
          .set({ resolvedAt: new Date(), resolution: 'sent', resolvedBy: adminEmail, issueNumber: issue.number, issueUrl: issue.url })
          .where(eq(feedback.id, feedbackId));
        await recordAdminAction(tx, {
          adminEmail,
          action: 'feedback.send',
          targetId: feedbackId,
          details: { issueNumber: issue.number, issueUrl: issue.url },
        });
        return issue;
      });
      if (outcome === 'not_found') return c.json(notFound, 404);
      if (outcome === 'github_failed') return c.json({ error: outcome }, 502);
      return c.json({ issue: outcome }, 201);
    })
    /** Closes feedback without an issue. */
    .post('/:feedbackId/dismiss', async (c) => {
      const feedbackId = c.req.param('feedbackId');
      if (!Id.safeParse(feedbackId).success) return c.json(notFound, 404);
      const adminEmail = c.get('user').email;
      const dismissed = await db.transaction(async (tx) => {
        const closed = await tx
          .update(feedback)
          .set({ resolvedAt: new Date(), resolution: 'dismissed', resolvedBy: adminEmail })
          .where(isOpen(feedbackId))
          .returning({ id: feedback.id });
        if (closed.length === 0) return false;
        await recordAdminAction(tx, { adminEmail, action: 'feedback.dismiss', targetId: feedbackId });
        return true;
      });
      return dismissed ? c.json({ dismissed: true as const }, 200) : c.json(notFound, 404);
    });
};
