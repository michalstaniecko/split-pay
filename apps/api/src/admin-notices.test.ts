import { randomUUID } from 'node:crypto';
import { AppConfig, type NewAppNotice } from '@split-pay/shared';
import { asc } from 'drizzle-orm';
import { parseResponse } from 'hono/client';
import { describe, expect, it } from 'vitest';
import { createTestApp } from '../test/app';
import { testDb } from '../test/db';
import { adminActions, appNotices } from './db/schema';

const ADMIN = 'moderator@example.com';
const updatePrompt = {
  maxVersion: '1.0.0',
  platforms: ['ios', 'android'],
  presentation: 'banner',
  dismissible: true,
  action: 'store',
  text: {
    en: { title: 'A new version is available', body: 'Update for the latest fixes.', actionLabel: 'Update' },
    pl: { title: 'Nowa wersja', body: 'Zaktualizuj aplikację.' },
  },
} as NewAppNotice;

describe('/admin/notices (#240)', () => {
  const { app, signIn, client } = createTestApp({ adminEmails: [ADMIN] });
  const log = async () =>
    (await testDb.db.select().from(adminActions).orderBy(asc(adminActions.createdAt))).map(({ action, adminEmail, targetId, details }) => ({
      action,
      adminEmail,
      targetId,
      details,
    }));
  const servedTo = async (version: string) => {
    const res = await app.request('/app-config', { headers: { 'x-app-platform': 'ios', 'x-app-version': version } });
    return AppConfig.parse(await res.json()).notices;
  };
  async function setup() {
    const notices = client(await signIn(ADMIN)).admin.notices;
    const { id } = await parseResponse(notices.$post({ json: updatePrompt }));
    return { notices, id };
  }

  it('creates a notice that the targeted versions get, and logs it', async () => {
    const { notices, id } = await setup();
    expect(await servedTo('1.0.0')).toEqual([{ id, ...updatePrompt }]);
    expect(await servedTo('1.0.1')).toEqual([]);
    expect((await parseResponse(notices.$get())).notices).toEqual([
      { id, createdAt: expect.any(String), notice: { id, ...updatePrompt } },
    ]);
    expect(await log()).toEqual([
      { action: 'notice.create', adminEmail: ADMIN, targetId: id, details: { notice: { id, ...updatePrompt } } },
    ]);
  });

  it('replaces a notice under the same id, logging it before and after', async () => {
    const { notices, id } = await setup();
    const { action: _, ...withoutButton } = updatePrompt;
    const edited = { ...withoutButton, maxVersion: '1.1.0' } as NewAppNotice;
    await parseResponse(notices[':noticeId'].$put({ param: { noticeId: id }, json: edited }));
    expect(await servedTo('1.1.0')).toEqual([{ id, ...edited }]);
    expect((await log()).at(-1)).toEqual({
      action: 'notice.update',
      adminEmail: ADMIN,
      targetId: id,
      details: { before: { id, ...updatePrompt }, notice: { id, ...edited } },
    });
  });

  it('ends a notice: apps stop getting it, the list keeps it', async () => {
    const { notices, id } = await setup();
    await parseResponse(notices[':noticeId'].end.$post({ param: { noticeId: id } }));
    expect(await servedTo('1.0.0')).toEqual([]);
    const [listed] = (await parseResponse(notices.$get())).notices;
    expect(listed?.notice?.endsAt).toEqual(expect.any(String));
    expect((await log()).map((entry) => entry.action)).toEqual(['notice.create', 'notice.end']);
  });

  it('lists a row that is not a valid notice, so it can be ended', async () => {
    const { notices } = await setup();
    const [broken] = await testDb.db
      .insert(appNotices)
      .values({
        maxVersion: '1.4',
        platforms: ['ios'],
        presentation: 'banner',
        dismissible: true,
        text: updatePrompt.text,
        createdAt: new Date(Date.now() + 1_000),
      })
      .returning();
    expect((await parseResponse(notices.$get())).notices[0]).toMatchObject({ id: broken!.id, notice: null });
    expect((await notices[':noticeId'].end.$post({ param: { noticeId: broken!.id } })).status).toBe(200);
  });

  it.each([
    ['a version that is not MAJOR.MINOR.PATCH', { maxVersion: '1.4' }],
    ['no platform', { platforms: [] }],
    ['versions the wrong way round', { minVersion: '1.2.0' }],
    ['an end before the start', { startsAt: '2027-01-02T00:00:00Z', endsAt: '2027-01-01T00:00:00Z' }],
    ['no English text', { text: { pl: updatePrompt.text.pl } }],
    ['a link that is not https', { action: { url: 'javascript:alert(1)' } }],
  ])('refuses %s, changing and logging nothing', async (_, wrong) => {
    const { notices, id } = await setup();
    const json = { ...updatePrompt, ...wrong } as NewAppNotice;
    expect((await notices.$post({ json })).status).toBe(400);
    expect((await notices[':noticeId'].$put({ param: { noticeId: id }, json })).status).toBe(400);
    expect(await servedTo('1.0.0')).toEqual([{ id, ...updatePrompt }]);
    expect(await log()).toHaveLength(1);
  });

  it.each([randomUUID(), 'not-an-id'])('answers 404 for a notice that does not exist (%s)', async (noticeId) => {
    const { notices } = await setup();
    expect((await notices[':noticeId'].$put({ param: { noticeId }, json: updatePrompt })).status).toBe(404);
    expect((await notices[':noticeId'].end.$post({ param: { noticeId } })).status).toBe(404);
    expect(await log()).toHaveLength(1);
  });

  it('lets the web panel edit: PUT passes the CORS preflight', async () => {
    const origin = 'https://tabwick.app';
    const res = await createTestApp({ webOrigins: [origin] }).app.request(`/admin/notices/${randomUUID()}`, {
      method: 'OPTIONS',
      headers: { origin, 'access-control-request-method': 'PUT', 'access-control-request-headers': 'content-type' },
    });
    expect(res.headers.get('access-control-allow-origin')).toBe(origin);
    expect(res.headers.get('access-control-allow-methods')).toContain('PUT');
  });

  it('is for admins only', async () => {
    const { id } = await setup();
    const asked = async (session?: { cookie: string }) => {
      const notices = client(session).admin.notices;
      const answers = [
        await notices.$get(),
        await notices.$post({ json: updatePrompt }),
        await notices[':noticeId'].$put({ param: { noticeId: id }, json: updatePrompt }),
        await notices[':noticeId'].end.$post({ param: { noticeId: id } }),
      ];
      return answers.map((answer) => answer.status);
    };
    expect(await asked()).toEqual([401, 401, 401, 401]);
    expect(await asked(await signIn('ania@example.com'))).toEqual([403, 403, 403, 403]);
    expect(await log()).toHaveLength(1);
  });
});
