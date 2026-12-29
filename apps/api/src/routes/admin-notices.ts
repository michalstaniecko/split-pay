import { zValidator } from '@hono/zod-validator';
import { AppNotice, Id, NewAppNotice } from '@split-pay/shared';
import { desc, eq } from 'drizzle-orm';
import { Hono, type MiddlewareHandler } from 'hono';
import { noticeFields } from '../app-config';
import type { Db } from '../db/client';
import { appNotices } from '../db/schema';
import type { AuthEnv } from '../middleware/require-user';
import { recordAdminAction } from './moderation';

const notFound = { error: 'not_found' as const };

type NoticeRow = typeof appNotices.$inferSelect;

const columnsOf = (notice: NewAppNotice) => ({
  maxVersion: notice.maxVersion,
  minVersion: notice.minVersion ?? null,
  platforms: notice.platforms,
  startsAt: notice.startsAt ? new Date(notice.startsAt) : null,
  endsAt: notice.endsAt ? new Date(notice.endsAt) : null,
  presentation: notice.presentation,
  dismissible: notice.dismissible,
  action: notice.action ?? null,
  text: notice.text,
});

/** `notice` is null when the row, typed in with SQL, is not a valid notice: no app gets it. */
function toAdminNotice(row: NoticeRow) {
  const notice = AppNotice.safeParse(noticeFields(row));
  return { id: row.id, createdAt: row.createdAt.toISOString(), notice: notice.success ? notice.data : null };
}

/**
 * In-app notices in the admin panel (#240, ADR-0033), mounted at `/admin/notices`.
 * Every change is recorded in the admin action log with the notice before and
 * after it (ADR-0030). A notice is ended, never deleted.
 */
export const adminNoticeRoutes = ({
  db,
  requireUser,
  requireAdmin,
}: {
  db: Db;
  requireUser: MiddlewareHandler<AuthEnv>;
  requireAdmin: MiddlewareHandler<AuthEnv>;
}) => {
  /** Changes one notice and records it; `undefined` when there is no such notice. */
  const change = (
    id: string,
    adminEmail: string,
    action: 'notice.update' | 'notice.end',
    columns: Partial<ReturnType<typeof columnsOf>>,
  ) =>
    db.transaction(async (tx) => {
      const [before] = await tx.select().from(appNotices).where(eq(appNotices.id, id)).for('update');
      if (!before) return undefined;
      const [after] = await tx.update(appNotices).set(columns).where(eq(appNotices.id, id)).returning();
      await recordAdminAction(tx, {
        adminEmail,
        action,
        targetId: id,
        details: { before: noticeFields(before), notice: noticeFields(after!) },
      });
      return after;
    });

  return new Hono<AuthEnv>()
    .use(requireUser)
    .use(requireAdmin)
    /** Every notice, newest first, ended ones too. */
    .get('/', async (c) => {
      const rows = await db.select().from(appNotices).orderBy(desc(appNotices.createdAt), desc(appNotices.id));
      return c.json({ notices: rows.map(toAdminNotice) }, 200);
    })
    .post('/', zValidator('json', NewAppNotice), async (c) => {
      const created = await db.transaction(async (tx) => {
        const [row] = await tx.insert(appNotices).values(columnsOf(c.req.valid('json'))).returning();
        await recordAdminAction(tx, {
          adminEmail: c.get('user').email,
          action: 'notice.create',
          targetId: row!.id,
          details: { notice: noticeFields(row!) },
        });
        return row!;
      });
      return c.json(toAdminNotice(created), 201);
    })
    /** Replaces the whole notice. Apps that dismissed it keep it dismissed: they remember its id. */
    .put('/:noticeId', zValidator('json', NewAppNotice), async (c) => {
      const noticeId = c.req.param('noticeId');
      if (!Id.safeParse(noticeId).success) return c.json(notFound, 404);
      const updated = await change(noticeId, c.get('user').email, 'notice.update', columnsOf(c.req.valid('json')));
      return updated ? c.json(toAdminNotice(updated), 200) : c.json(notFound, 404);
    })
    /** Ends a notice now. Works for an invalid row too, which can't be edited. */
    .post('/:noticeId/end', async (c) => {
      const noticeId = c.req.param('noticeId');
      if (!Id.safeParse(noticeId).success) return c.json(notFound, 404);
      const ended = await change(noticeId, c.get('user').email, 'notice.end', { endsAt: new Date() });
      return ended ? c.json(toAdminNotice(ended), 200) : c.json(notFound, 404);
    });
};
