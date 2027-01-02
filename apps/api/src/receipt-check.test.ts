import { randomUUID } from 'node:crypto';
import type { NewEntry } from '@split-pay/shared';
import { eq } from 'drizzle-orm';
import { parseResponse } from 'hono/client';
import { describe, expect, it, vi } from 'vitest';
import { createTestApp } from '../test/app';
import { testDb } from '../test/db';
import { photos, receiptChecks } from './db/schema';
import { runReceiptChecks } from './receipt-check/check-job';

const ADMIN = 'moderator@example.com';
const MINUTE_MS = 60_000;
const inMinutes = (minutes: number) => new Date(Date.now() + minutes * MINUTE_MS);

/** Ania's group which Bartek joined, with Ania's photo on an expense. */
async function setup({ receiptCheck = true } = {}) {
  const testApp = createTestApp({ adminEmails: [ADMIN], receiptCheck });
  const { client, signIn, uploadReceipt, storage } = testApp;
  const ania = await signIn('ania@example.com');
  const bartek = await signIn('bartek@example.com');
  const admin = await signIn(ADMIN);
  const group = await parseResponse(
    client(ania).groups.$post({
      json: { id: randomUUID(), name: 'Kreta', emoji: '🏖️', color: '#1E88E5', baseCurrency: 'PLN', startDate: null, endDate: null },
    }),
  );
  const groupId = group.id;
  const { token } = await parseResponse(client(ania).groups[':groupId'].link.$get({ param: { groupId } }));
  await parseResponse(client(bartek).links[':token'].join.$post({ param: { token } }));
  const entryId = randomUUID();
  const { photoId } = await uploadReceipt(ania, groupId, entryId);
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
  const showsReceipt = vi.fn<(jpeg: Uint8Array, onUsage: (usage: { model: string; inputTokens: number; outputTokens: number }) => void) => Promise<boolean>>(
    async (_jpeg, onUsage) => {
      onUsage({ model: 'qwen', inputTokens: 500, outputTokens: 20 });
      return true;
    },
  );
  const runChecks = (now?: Date) => runReceiptChecks({ db: testDb.db, storage, checker: { showsReceipt } }, now);
  const receiptsOf = (session: { cookie: string }) =>
    parseResponse(client(session).groups[':groupId'].receipts.$get({ param: { groupId } }));
  const checkShownTo = async (session: { cookie: string }) => (await receiptsOf(session)).receipts.map((r) => r.check);
  const openReports = async () => (await parseResponse(client(admin).admin.reports.$get())).reports;
  const flagged = async () => {
    showsReceipt.mockResolvedValue(false);
    await attach();
    await runChecks();
  };
  return { ...testApp, ania, bartek, admin, groupId, entryId, photoId, attach, showsReceipt, runChecks, receiptsOf, checkShownTo, openReports, flagged };
}

describe('receipt check (ADR-0038)', () => {
  it('checks a photo once, when an entry uses it, and leaves a receipt alone', async () => {
    const { ania, attach, showsReceipt, runChecks, checkShownTo, openReports } = await setup();
    await runChecks();
    expect(showsReceipt).not.toHaveBeenCalled();
    await attach();
    expect(await checkShownTo(ania)).toEqual(['pending']);
    await runChecks();
    await runChecks(inMinutes(10));
    expect(showsReceipt).toHaveBeenCalledTimes(1);
    expect(await checkShownTo(ania)).toEqual([null]);
    expect(await openReports()).toEqual([]);
    expect(await testDb.db.select().from(receiptChecks)).toMatchObject([
      { outcome: 'receipt', model: 'qwen', inputTokens: 500, outputTokens: 20 },
    ]);
  });

  it('reports another photo to the admins; it stays visible and only its author is told', async () => {
    const { ania, bartek, photoId, groupId, receiptsOf, checkShownTo, openReports, flagged } = await setup();
    await flagged();
    expect(await openReports()).toMatchObject([
      {
        reason: 'not_receipt',
        reporter: null,
        reportedUser: { id: ania.userId },
        target: { kind: 'photo', id: photoId, groupId, photoKind: 'receipt' },
      },
    ]);
    expect(await checkShownTo(ania)).toEqual(['under_review']);
    expect(await checkShownTo(bartek)).toEqual([null]);
    expect((await receiptsOf(bartek)).receipts).toMatchObject([{ photoId, url: expect.any(String) }]);
  });

  it('clears the notice once an admin says the photo is fine, and never checks it again', async () => {
    const { ania, admin, client, showsReceipt, runChecks, checkShownTo, openReports, flagged } = await setup();
    await flagged();
    const [report] = await openReports();
    await parseResponse(client(admin).admin.reports[':reportId'].dismiss.$post({ param: { reportId: report!.id } }));
    await runChecks(inMinutes(10));
    expect(showsReceipt).toHaveBeenCalledTimes(1);
    expect(await checkShownTo(ania)).toEqual([null]);
    expect(await openReports()).toEqual([]);
  });

  it('shows the photo as removed when an admin deletes it, and keeps the usage', async () => {
    const { ania, admin, client, photoId, entryId, receiptsOf, openReports, flagged } = await setup();
    await flagged();
    await parseResponse(client(admin).admin.photos[':photoId'].$delete({ param: { photoId } }));
    expect(await receiptsOf(ania)).toMatchObject({ receipts: [], removedByReport: [entryId] });
    expect(await openReports()).toEqual([]);
    expect(await testDb.db.select().from(receiptChecks)).toMatchObject([{ photoId: null, outcome: 'not_receipt' }]);
  });

  it('tries again after a failure, three times at most, and never flags a photo it could not check', async () => {
    const { attach, showsReceipt, runChecks, openReports } = await setup();
    showsReceipt.mockRejectedValue(new Error('OVHcloud AI Endpoints refused to check a receipt photo: 503'));
    await attach();
    await expect(runChecks()).rejects.toThrow('503');
    await runChecks(inMinutes(1));
    expect(showsReceipt).toHaveBeenCalledTimes(1);
    await expect(runChecks(inMinutes(6))).rejects.toThrow('503');
    await expect(runChecks(inMinutes(12))).rejects.toThrow('503');
    await runChecks(inMinutes(30));
    expect(showsReceipt).toHaveBeenCalledTimes(3);
    expect(await testDb.db.select().from(receiptChecks)).toMatchObject([{ attempts: 3, outcome: 'failed' }]);
    expect(await openReports()).toEqual([]);
  });

  it('lets only one of two API instances check a photo', async () => {
    const { attach, showsReceipt, runChecks } = await setup();
    await attach();
    await Promise.all([runChecks(), runChecks()]);
    expect(showsReceipt).toHaveBeenCalledTimes(1);
  });

  it('skips photos added more than a day ago, as before the check was turned on', async () => {
    const { ania, photoId, attach, showsReceipt, runChecks, checkShownTo } = await setup();
    await attach();
    await testDb.db.update(photos).set({ attachedAt: inMinutes(-25 * 60) }).where(eq(photos.id, photoId));
    await runChecks();
    expect(showsReceipt).not.toHaveBeenCalled();
    expect(await checkShownTo(ania)).toEqual([null]);
  });

  it('says in /flags whether photos are checked, and shows nothing as pending when they are not', async () => {
    const { ania, attach, client, checkShownTo } = await setup({ receiptCheck: false });
    expect(await parseResponse(client().flags.$get())).toMatchObject({ receiptCheck: false });
    await attach();
    expect(await checkShownTo(ania)).toEqual([null]);
    expect(await parseResponse(createTestApp({ receiptCheck: true }).client().flags.$get())).toMatchObject({ receiptCheck: true });
  });

  it('does not let a user pick the reason of the check', async () => {
    const { bartek, client, attach, photoId } = await setup();
    await attach();
    const res = await client(bartek).reports.$post({ json: { kind: 'photo', photoId, reason: 'not_receipt' as 'spam', details: '' } });
    expect(res.status).toBe(400);
  });
});
