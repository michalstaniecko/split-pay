import { randomUUID } from 'node:crypto';
import { asc } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';
import { createTestApp } from '../test/app';
import { testDb } from '../test/db';
import { adminActionRetentionCutoff, runAdminActionRetention } from './admin-action-retention';
import { accountBlocks, adminActions } from './db/schema';

const ADMIN = 'moderator@example.com';
const NOW = new Date('2027-06-15T03:00:00.000Z');

/** Writes a log entry created at `createdAt`; returns its id. */
async function entryAt(createdAt: Date): Promise<string> {
  const [row] = await testDb.db
    .insert(adminActions)
    .values({ adminEmail: ADMIN, action: 'report.dismiss', targetId: randomUUID(), details: {}, createdAt })
    .returning({ id: adminActions.id });
  return row!.id;
}

const remainingIds = async () =>
  (await testDb.db.select({ id: adminActions.id }).from(adminActions).orderBy(asc(adminActions.createdAt))).map(
    (r) => r.id,
  );

describe('adminActionRetentionCutoff', () => {
  it('is 12 calendar months before now', () => {
    expect(adminActionRetentionCutoff(NOW).toISOString()).toBe('2026-06-15T03:00:00.000Z');
  });
});

describe('admin action log retention (#180)', () => {
  const { signIn, client } = createTestApp({ adminEmails: [ADMIN] });

  it('deletes entries older than 12 months and keeps newer ones', async () => {
    await entryAt(new Date('2025-01-01T00:00:00.000Z'));
    await entryAt(new Date('2026-06-15T02:59:59.999Z'));
    const atCutoff = await entryAt(new Date('2026-06-15T03:00:00.000Z'));
    const recent = await entryAt(new Date('2027-06-14T00:00:00.000Z'));

    expect(await runAdminActionRetention(testDb.db, NOW)).toBe(2);
    expect(await remainingIds()).toEqual([atCutoff, recent]);
    expect(await runAdminActionRetention(testDb.db, NOW)).toBe(0);
  });

  it('expires the entries of a block, but not the block itself', async () => {
    const ania = await signIn('ania@example.com');
    const admin = await signIn(ADMIN);
    const block = await client(admin).admin.users[':userId'].block.$post({
      param: { userId: ania.userId },
      json: { reason: 'repeated nudity' },
    });
    expect(block.status).toBe(200);

    const inThirteenMonths = new Date(Date.now() + 13 * 31 * 24 * 60 * 60 * 1000);
    expect(await runAdminActionRetention(testDb.db, inThirteenMonths)).toBe(1);
    expect(await remainingIds()).toEqual([]);
    expect(await testDb.db.select().from(accountBlocks)).toHaveLength(1);
  });

  it('unblocking deletes the block row, so the email is kept only while blocked', async () => {
    const ania = await signIn('ania@example.com');
    const admin = await signIn(ADMIN);
    await client(admin).admin.users[':userId'].block.$post({
      param: { userId: ania.userId },
      json: { reason: 'repeated nudity' },
    });
    expect(await testDb.db.select().from(accountBlocks)).toHaveLength(1);

    const unblock = await client(admin).admin.users[':userId'].block.$delete({ param: { userId: ania.userId } });
    expect(unblock.status).toBe(200);
    expect(await testDb.db.select().from(accountBlocks)).toEqual([]);
  });
});
