import { AppConfig } from '@split-pay/shared';
import { describe, expect, it, vi } from 'vitest';
import { createTestApp } from '../test/app';
import { testDb } from '../test/db';
import { appNotices } from './db/schema';

const HOUR = 60 * 60 * 1000;
const updatePrompt = {
  maxVersion: '1.4.0',
  platforms: ['ios', 'android'],
  presentation: 'banner',
  dismissible: true,
  action: 'store',
  text: { en: { title: 'A new version is available', body: 'Update to get the latest fixes.', actionLabel: 'Update' } },
};

async function insertNotice(overrides: Partial<typeof appNotices.$inferInsert> = {}): Promise<string> {
  const [row] = await testDb.db
    .insert(appNotices)
    .values({ ...updatePrompt, ...overrides })
    .returning({ id: appNotices.id });
  return row!.id;
}

const from = (platform: string, version: string) => ({ 'x-app-platform': platform, 'x-app-version': version });

describe('notices at /app-config (ADR-0033)', () => {
  const { app } = createTestApp();
  const noticeIds = async (headers: Record<string, string> = {}) => {
    const res = await app.request('/app-config', { headers });
    expect(res.status).toBe(200);
    return AppConfig.parse(await res.json()).notices.map((notice) => notice.id);
  };

  it('serves a notice to the versions and platforms it targets', async () => {
    const id = await insertNotice({ minVersion: '1.2.0', platforms: ['ios'] });
    expect(await noticeIds(from('ios', '1.4.0'))).toEqual([id]);
    expect(await noticeIds(from('ios', '1.2.0'))).toEqual([id]);
    expect(await noticeIds(from('ios', '1.4.1'))).toEqual([]);
    expect(await noticeIds(from('ios', '1.1.9'))).toEqual([]);
    expect(await noticeIds(from('android', '1.3.0'))).toEqual([]);
  });

  it('serves the notice as stored, without the database columns the app does not use', async () => {
    const id = await insertNotice({ startsAt: new Date('2026-01-01T00:00:00Z') });
    const res = await app.request('/app-config', { headers: from('android', '1.0.0') });
    expect(((await res.json()) as { notices: unknown }).notices).toEqual([{ id, ...updatePrompt, startsAt: '2026-01-01T00:00:00.000Z' }]);
  });

  it('serves nothing to the web or to a request without version headers', async () => {
    await insertNotice();
    expect(await noticeIds()).toEqual([]);
    expect(await noticeIds(from('web', '1.0.0'))).toEqual([]);
  });

  it('serves a notice only between startsAt and endsAt', async () => {
    const now = Date.now();
    const running = await insertNotice({ startsAt: new Date(now - HOUR), endsAt: new Date(now + HOUR) });
    await insertNotice({ startsAt: new Date(now + HOUR) });
    await insertNotice({ endsAt: new Date(now - HOUR) });
    expect(await noticeIds(from('ios', '1.0.0'))).toEqual([running]);
  });

  it('serves the newest notice first', async () => {
    const older = await insertNotice({ createdAt: new Date(Date.now() - HOUR) });
    const newer = await insertNotice();
    expect(await noticeIds(from('ios', '1.0.0'))).toEqual([newer, older]);
  });

  it('leaves out a row that is not a valid notice and logs it', async () => {
    const logged = vi.spyOn(console, 'error').mockImplementation(() => {});
    const broken = await insertNotice({ maxVersion: '1.4', text: { pl: { title: 'Bez angielskiego', body: '…' } } });
    const valid = await insertNotice({ createdAt: new Date(Date.now() - HOUR) });
    expect(await noticeIds(from('ios', '1.0.0'))).toEqual([valid]);
    expect(logged).toHaveBeenCalledWith(expect.stringContaining(broken), expect.anything());
    logged.mockRestore();
  });
});
