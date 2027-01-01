import { randomUUID } from 'node:crypto';
import { type NewEntry, type ReceiptReading } from '@split-pay/shared';
import { parseResponse } from 'hono/client';
import { describe, expect, it, vi } from 'vitest';
import { createTestApp } from '../test/app';
import { testDb } from '../test/db';
import { receiptReadings } from './db/schema';
import { type ReceiptReader, UnreadableReceiptError } from './receipt-reading/receipt-reader';

const reading: ReceiptReading = {
  currency: 'EUR',
  total: 500,
  lines: [{ text: 'Τζατζίκι', translation: 'tzatziki', amount: 500, discount: 0, box: null, unsure: false }],
};
const workingReader = (): ReceiptReader => ({ read: vi.fn(async () => reading) });

/** Ania's group which Bartek joined, and Ania's receipt not attached to an entry yet. */
async function setup(options: Parameters<typeof createTestApp>[0]) {
  const testApp = createTestApp(options);
  const { client, signIn, uploadReceipt } = testApp;
  const ania = await signIn('ania@example.com');
  const bartek = await signIn('bartek@example.com');
  const celina = await signIn('celina@example.com');
  const group = await parseResponse(
    client(ania).groups.$post({
      json: { id: randomUUID(), name: 'Kreta', emoji: '🏖️', color: '#1E88E5', baseCurrency: 'PLN', startDate: null, endDate: null },
    }),
  );
  const groupId = group.id;
  const { token } = await parseResponse(client(ania).groups[':groupId'].link.$get({ param: { groupId } }));
  await parseResponse(client(bartek).links[':token'].join.$post({ param: { token } }));
  const entryId = randomUUID();
  const { photoId, key } = await uploadReceipt(ania, groupId, entryId);
  const read = (session: { cookie: string }, target: { groupId?: string; photoId?: string } = {}) =>
    client(session).groups[':groupId'].receipts[':photoId'].reading.$post({
      param: { groupId, photoId, ...target },
      json: { language: 'pl', currency: 'EUR' },
    });
  const attach = () => {
    const expense: NewEntry = {
      kind: 'expense',
      id: entryId,
      date: '2026-07-11',
      title: 'Tawerna',
      amount: 500,
      currency: 'PLN',
      rateToBase: '1',
      category: 'food',
      receiptPhotoId: photoId,
      payers: [{ memberId: group.ownerMemberId, amount: 500 }],
      split: { mode: 'equal', memberIds: [group.ownerMemberId] },
    };
    return parseResponse(client(ania).groups[':groupId'].entries.$post({ param: { groupId }, json: expense }));
  };
  return { ...testApp, ania, bartek, celina, key, photoId, read, attach };
}

describe('receipt reading (ADR-0036)', () => {
  it('reads my upload before it belongs to an entry', async () => {
    const receiptReader = workingReader();
    const { ania, read } = await setup({ receiptReader });
    const res = await read(ania);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual(reading);
    expect(receiptReader.read).toHaveBeenCalledWith(
      { jpeg: expect.any(Uint8Array) },
      { language: 'pl', currency: 'EUR' },
      expect.any(Function),
    );
  });

  it("shows another member's receipt to the reader only once it is on an entry", async () => {
    const receiptReader = workingReader();
    const { bartek, read, attach } = await setup({ receiptReader });
    expect((await read(bartek)).status).toBe(404);
    expect(receiptReader.read).not.toHaveBeenCalled();
    await attach();
    expect((await read(bartek)).status).toBe(200);
  });

  it('gives nothing to non-members and for unknown or missing photos', async () => {
    const receiptReader = workingReader();
    const { ania, celina, read, attach, storage, key } = await setup({ receiptReader });
    await attach();
    expect((await read(celina)).status).toBe(404);
    expect((await read(ania, { photoId: randomUUID() })).status).toBe(404);
    storage.objects.delete(key);
    expect((await read(ania)).status).toBe(404);
    expect(receiptReader.read).not.toHaveBeenCalled();
  });

  it('stops an account at its daily limit, and only that account', async () => {
    const readingLimits = { perAccount: 2, total: 100 };
    const { ania, bartek, read, attach } = await setup({ receiptReader: workingReader(), readingLimits });
    await attach();
    const yesterday = new Date(Date.now() - 25 * 60 * 60 * 1000);
    await testDb.db.insert(receiptReadings).values({ requestedBy: ania.userId, requestedAt: yesterday });
    const statuses = await Promise.all([read(ania), read(ania), read(ania)]);
    expect(statuses.map((res) => res.status).sort()).toEqual([200, 200, 429]);
    const refused = await read(ania);
    expect(await refused.json()).toEqual({ error: 'daily_reading_limit', limit: 2 });
    expect((await read(bartek)).status).toBe(200);
  });

  it('stops everyone at the total limit, also counting deleted accounts', async () => {
    const receiptReader = workingReader();
    const { ania, read } = await setup({ receiptReader, readingLimits: { perAccount: 5, total: 1 } });
    await testDb.db.insert(receiptReadings).values({ requestedBy: null });
    const refused = await read(ania);
    expect([refused.status, await refused.json()]).toEqual([429, { error: 'total_reading_limit', limit: 1 }]);
    expect(receiptReader.read).not.toHaveBeenCalled();
  });

  it('tells an unreadable photo from a failing provider, and reports only the latter', async () => {
    const errorReporter = { capture: vi.fn(), captureJob: vi.fn(), captureDbConnection: vi.fn() };
    const read = vi.fn<ReceiptReader['read']>();
    const { ania, read: request } = await setup({ receiptReader: { read }, errorReporter });

    read.mockRejectedValueOnce(new UnreadableReceiptError());
    const unreadable = await request(ania);
    expect([unreadable.status, await unreadable.json()]).toEqual([422, { error: 'receipt_unreadable' }]);
    expect(errorReporter.captureJob).not.toHaveBeenCalled();

    const outage = new Error('OVHcloud AI Endpoints refused to read a receipt: 503');
    read.mockRejectedValueOnce(outage);
    const failed = await request(ania);
    expect([failed.status, await failed.json()]).toEqual([502, { error: 'receipt_reading_failed' }]);
    expect(errorReporter.captureJob).toHaveBeenCalledWith(outage, 'receipt-reading');
  });

  it('is announced in the feature flags only when configured', async () => {
    const off = await setup({});
    expect((await off.read(off.ania)).status).toBe(503);
    expect(await parseResponse(off.client().flags.$get())).toMatchObject({ receiptReading: false });
    const on = createTestApp({ receiptReader: workingReader() });
    expect(await parseResponse(on.client().flags.$get())).toMatchObject({ receiptReading: true });
  });
});
