import { asc } from 'drizzle-orm';
import { parseResponse } from 'hono/client';
import { describe, expect, it } from 'vitest';
import { createTestApp } from '../test/app';
import { testDb } from '../test/db';
import { receiptReadings } from './db/schema';
import { finishReading, runReadingRetention, startReading } from './receipt-reading/reading-log';

const ADMIN = 'moderator@example.com';
const limits = { perAccount: 10, total: 100 };
const DAY_MS = 24 * 60 * 60 * 1000;
const daysAgo = (days: number) => new Date(Date.now() - days * DAY_MS);

describe('/admin/ai-usage (ADR-0036)', () => {
  const { signIn, client } = createTestApp({ adminEmails: [ADMIN], readingLimits: limits });

  it('adds up readings and tokens by day, model and account', async () => {
    const admin = await signIn(ADMIN);
    const ania = await signIn('ania@example.com');
    const used = { model: 'qwen', inputTokens: 2_000, outputTokens: 500 };
    for (const outcome of ['read', 'failed'] as const) {
      const started = await startReading(testDb.db, ania.userId, limits);
      if (!started.allowed) throw new Error('over the limit');
      await finishReading(testDb.db, started.id, outcome, outcome === 'read' ? used : undefined);
    }
    await testDb.db.insert(receiptReadings).values([
      { requestedAt: daysAgo(5), outcome: 'read', ...used },
      { requestedAt: daysAgo(40), outcome: 'read', ...used },
    ]);

    const usage = await parseResponse(client(admin).admin['ai-usage'].$get());
    expect(usage).toMatchObject({
      enabled: false,
      limits,
      last24Hours: { readings: 2, failed: 1, inputTokens: 2_000, outputTokens: 500 },
      last30Days: { readings: 3, failed: 1, inputTokens: 4_000, outputTokens: 1_000 },
      models: [{ model: 'qwen', readings: 2, inputTokens: 4_000 }],
      accounts: [{ email: 'ania@example.com', readings: 2, failed: 1, inputTokens: 2_000 }],
    });
    expect(usage.days.at(-1)).toMatchObject({ date: daysAgo(5).toISOString().slice(0, 10), readings: 1 });
  });

  it('is only for admins', async () => {
    const ania = await signIn('ania@example.com');
    expect((await client(ania).admin['ai-usage'].$get()).status).toBe(403);
    expect((await client().admin['ai-usage'].$get()).status).toBe(401);
  });

  it('forgets the account after 30 days and the reading after 12 months', async () => {
    const { userId } = await signIn('ania@example.com');
    await testDb.db
      .insert(receiptReadings)
      .values([400, 31, 29].map((days) => ({ requestedBy: userId, requestedAt: daysAgo(days) })));
    await runReadingRetention(testDb.db, new Date());
    const left = await testDb.db.select().from(receiptReadings).orderBy(asc(receiptReadings.requestedAt));
    expect(left.map((row) => row.requestedBy)).toEqual([null, userId]);
  });
});
