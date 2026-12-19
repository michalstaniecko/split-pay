import { randomUUID } from 'node:crypto';
import type { Change, ContentReportRequest, NewEntry, PhotoReportRequest } from '@split-pay/shared';
import { parseResponse } from 'hono/client';
import { describe, expect, it } from 'vitest';
import { createTestApp } from '../test/app';

type Session = { cookie: string; userId: string };

const ADMIN = 'moderator@example.com';
const OTHER_ADMIN = 'second-moderator@example.com';

describe('content reporting, admin panel, account blocking (#27)', () => {
  const { app, signIn, client, storage, json, uploadReceipt } = createTestApp({ adminEmails: [ADMIN, OTHER_ADMIN] });

  /**
   * Ania's group which Bartek joined, with Ania's receipt on an expense and
   * Bartek's avatar. Celina shares no group with them.
   */
  async function setup() {
    const ania = await signIn('ania@example.com');
    const bartek = await signIn('bartek@example.com');
    const celina = await signIn('celina@example.com');
    const admin = await signIn(ADMIN);
    const group = await parseResponse(
      client(ania).groups.$post({
        json: { id: randomUUID(), name: 'Mazury', emoji: '⛵', color: '#1E88E5', baseCurrency: 'PLN', startDate: null, endDate: null },
      }),
    );
    const groupId = group.id;
    const { token } = await parseResponse(client(ania).groups[':groupId'].link.$get({ param: { groupId } }));
    const { memberId: bartekMemberId } = await parseResponse(client(bartek).links[':token'].join.$post({ param: { token } }));

    const entryId = randomUUID();
    const receipt = await uploadReceipt(ania, groupId, entryId);
    const me = group.ownerMemberId;
    const expense: NewEntry = {
      kind: 'expense',
      id: entryId,
      date: '2026-07-11',
      title: 'Zakupy',
      amount: 12_000,
      currency: 'PLN',
      rateToBase: '1',
      category: 'groceries',
      receiptPhotoId: receipt.photoId,
      payers: [{ memberId: me, amount: 12_000 }],
      split: { mode: 'equal', memberIds: [me] },
    };
    await parseResponse(client(ania).groups[':groupId'].entries.$post({ param: { groupId }, json: expense }));

    const issuedAvatar = await parseResponse(
      client(bartek).me.avatar.uploads.$post({ json: { contentType: 'image/jpeg', size: 1000 } }),
    );
    storage.put(issuedAvatar.upload);
    await parseResponse(client(bartek).me.avatar.$put({ json: { photoId: issuedAvatar.photoId } }));

    return {
      ania,
      bartek,
      celina,
      admin,
      groupId,
      entryId,
      expense,
      aniaMemberId: me,
      bartekMemberId,
      receipt,
      avatar: { photoId: issuedAvatar.photoId, key: storage.keyOf(issuedAvatar.upload) },
    };
  }

  const report = (session: Session, body: Partial<PhotoReportRequest> & { photoId: string }) =>
    client(session).reports.$post({ json: { reason: 'sexual', ...body } as PhotoReportRequest });
  const openReports = async (session: Session) => parseResponse(client(session).admin.reports.$get());
  const reportContent = (session: Session, body: ContentReportRequest) => client(session).reports.$post({ json: body });
  const history = async (session: Session, groupId: string) =>
    (await parseResponse(client(session).groups[':groupId'].changes.$get({ param: { groupId }, query: {} }))) as Change[];
  const adminLog = async (session: Session, targetId: string) =>
    (await parseResponse(client(session).admin.actions.$get({ query: { targetId } }))).actions;

  describe('reporting', () => {
    it('a member reports a receipt photo and a group mate reports an avatar, with a reason', async () => {
      const { ania, bartek, admin, receipt, avatar } = await setup();

      const res = await report(bartek, { photoId: receipt.photoId, reason: 'violence', details: 'gore' });
      expect(res.status).toBe(201);
      expect(await res.json()).toEqual({ reported: true });
      expect((await report(ania, { photoId: avatar.photoId, reason: 'harassment' })).status).toBe(201);

      const { reports } = await openReports(admin);
      expect(reports).toHaveLength(2);
      expect(reports).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            reason: 'violence',
            details: 'gore',
            reporter: { id: bartek.userId, email: 'bartek@example.com' },
            reportedUser: expect.objectContaining({ id: ania.userId, email: 'ania@example.com', blocked: false }),
            photo: expect.objectContaining({ id: receipt.photoId, kind: 'receipt', url: expect.stringContaining(receipt.key) }),
          }),
          expect.objectContaining({
            reason: 'harassment',
            reportedUser: expect.objectContaining({ id: bartek.userId }),
            photo: expect.objectContaining({ id: avatar.photoId, kind: 'avatar' }),
          }),
        ]),
      );
    });

    it('reporting the same photo twice keeps one open report', async () => {
      const { bartek, admin, receipt } = await setup();
      await report(bartek, { photoId: receipt.photoId });
      expect((await report(bartek, { photoId: receipt.photoId, reason: 'spam' })).status).toBe(201);
      expect((await openReports(admin)).reports).toHaveLength(1);
    });

    it("can't report photos the reporter can't see (404, existence not revealed) or while signed out", async () => {
      const { celina, admin, receipt, avatar } = await setup();
      expect((await report(celina, { photoId: receipt.photoId })).status).toBe(404);
      expect((await report(celina, { photoId: avatar.photoId })).status).toBe(404);
      expect((await report(celina, { photoId: randomUUID() })).status).toBe(404);
      expect(
        (await app.request('/reports', json({ photoId: receipt.photoId, reason: 'spam' }))).status,
      ).toBe(401);
      expect((await openReports(admin)).reports).toEqual([]);
    });

    it('a report gives the reporter nothing new: no admin data, no access to the photo', async () => {
      const { bartek, celina, avatar } = await setup();
      // Celina can't see Bartek's avatar; reporting doesn't change that.
      await report(bartek, { photoId: avatar.photoId });
      expect((await client(bartek).admin.reports.$get()).status).toBe(403);
      expect((await client(celina).groups.$get()).status).toBe(200);
      expect((await report(celina, { photoId: avatar.photoId })).status).toBe(404);
    });
  });

  describe('reporting entries, members and groups (#220)', () => {
    it('a member reports an entry, a member and a group; the admin sees the reported text and the account behind it', async () => {
      const { ania, bartek, admin, groupId, entryId, bartekMemberId } = await setup();
      const before = await parseResponse(client(ania).groups[':groupId'].$get({ param: { groupId } }));
      const bartekName = before.members.find((m) => m.id === bartekMemberId)!.displayName;

      expect((await reportContent(bartek, { kind: 'entry', groupId, entryId, reason: 'spam', details: 'ad' })).status).toBe(201);
      expect((await reportContent(ania, { kind: 'member', groupId, memberId: bartekMemberId, reason: 'harassment', details: '' })).status).toBe(
        201,
      );
      expect((await reportContent(bartek, { kind: 'group', groupId, reason: 'illegal', details: '' })).status).toBe(201);

      const { reports } = await openReports(admin);
      expect(reports).toHaveLength(3);
      expect(reports).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            reason: 'spam',
            details: 'ad',
            photo: null,
            target: {
              kind: 'entry',
              id: entryId,
              groupId,
              snapshot: { title: 'Zakupy' },
              current: { entryKind: 'expense', title: 'Zakupy', deleted: false },
            },
            reporter: { id: bartek.userId, email: 'bartek@example.com' },
            reportedUser: expect.objectContaining({ id: ania.userId, blocked: false }),
          }),
          expect.objectContaining({
            reason: 'harassment',
            target: { kind: 'member', id: bartekMemberId, groupId, snapshot: { displayName: bartekName }, current: { displayName: bartekName } },
            reportedUser: expect.objectContaining({ id: bartek.userId }),
          }),
          expect.objectContaining({
            reason: 'illegal',
            target: { kind: 'group', id: groupId, groupId, snapshot: { name: 'Mazury', emoji: '⛵' }, current: { name: 'Mazury', emoji: '⛵' } },
            reportedUser: expect.objectContaining({ id: ania.userId }),
          }),
        ]),
      );
    });

    it('a member without an account has no reported user; the report keeps the text after an edit', async () => {
      const { ania, bartek, admin, groupId } = await setup();
      const tomek = await parseResponse(
        client(ania).groups[':groupId'].members.$post({ param: { groupId }, json: { id: randomUUID(), displayName: 'Tomek' } }),
      );
      await reportContent(bartek, { kind: 'member', groupId, memberId: tomek.id, reason: 'harassment', details: '' });
      await parseResponse(
        client(ania).groups[':groupId'].members[':memberId'].$patch({ param: { groupId, memberId: tomek.id }, json: { displayName: 'Tomasz' } }),
      );
      const [open] = (await openReports(admin)).reports;
      expect(open).toMatchObject({
        reportedUser: null,
        target: { kind: 'member', snapshot: { displayName: 'Tomek' }, current: { displayName: 'Tomasz' } },
      });
    });

    it('a body without a kind is a photo report (older app builds); photo reports carry their target too', async () => {
      const { bartek, admin, groupId, receipt } = await setup();
      expect((await report(bartek, { photoId: receipt.photoId })).status).toBe(201);
      const [open] = (await openReports(admin)).reports;
      expect(open?.target).toEqual({
        kind: 'photo',
        id: receipt.photoId,
        groupId,
        photoKind: 'receipt',
        snapshot: null,
        current: { entryId: expect.any(String), url: expect.stringContaining(receipt.key) },
      });
      // Reporting it again with an explicit kind is the same report.
      expect((await reportContent(bartek, { kind: 'photo', photoId: receipt.photoId, reason: 'spam', details: '' })).status).toBe(201);
      expect((await openReports(admin)).reports).toHaveLength(1);
    });

    it('one open report per reporter and target', async () => {
      const { bartek, admin, groupId, entryId } = await setup();
      await reportContent(bartek, { kind: 'entry', groupId, entryId, reason: 'spam', details: '' });
      await reportContent(bartek, { kind: 'entry', groupId, entryId, reason: 'other', details: 'again' });
      await reportContent(bartek, { kind: 'group', groupId, reason: 'spam', details: '' });
      expect((await openReports(admin)).reports).toHaveLength(2);
    });

    it("can't report entries, members or groups the reporter can't see (404)", async () => {
      const { ania, celina, admin, groupId, entryId, bartekMemberId } = await setup();
      expect((await reportContent(celina, { kind: 'entry', groupId, entryId, reason: 'spam', details: '' })).status).toBe(404);
      expect((await reportContent(celina, { kind: 'member', groupId, memberId: bartekMemberId, reason: 'spam', details: '' })).status).toBe(
        404,
      );
      expect((await reportContent(celina, { kind: 'group', groupId, reason: 'spam', details: '' })).status).toBe(404);
      // An entry or member of another group, named with one of my groups, is unknown too.
      const other = await parseResponse(
        client(celina).groups.$post({
          json: { id: randomUUID(), name: 'Inna', emoji: '🏠', color: '#1E88E5', baseCurrency: 'PLN', startDate: null, endDate: null },
        }),
      );
      expect(
        (await reportContent(celina, { kind: 'member', groupId: other.id, memberId: bartekMemberId, reason: 'spam', details: '' })).status,
      ).toBe(404);
      expect((await reportContent(celina, { kind: 'entry', groupId: other.id, entryId, reason: 'spam', details: '' })).status).toBe(404);
      expect((await reportContent(ania, { kind: 'entry', groupId, entryId: randomUUID(), reason: 'spam', details: '' })).status).toBe(404);
      expect((await openReports(admin)).reports).toEqual([]);
    });
  });

  describe('redaction (#220)', () => {
    it("redacting an entry replaces its title with '—', also in the history, closes its reports and is logged", async () => {
      const { ania, bartek, admin, groupId, entryId, expense } = await setup();
      const entryApi = client(ania).groups[':groupId'].entries[':entryId'];
      await parseResponse(
        entryApi.$put({ param: { groupId, entryId }, json: { baseVersion: 1, entry: { ...expense, title: 'Zakupy ze spamem' } } }),
      );
      await reportContent(bartek, { kind: 'entry', groupId, entryId, reason: 'spam', details: '' });
      const [open] = (await openReports(admin)).reports;

      const res = await client(admin).admin.entries[':entryId'].redact.$post({ param: { entryId } });
      expect(res.status).toBe(200);
      expect(await res.json()).toEqual({ redacted: true });

      const sync = await parseResponse(client(bartek).groups[':groupId'].sync.$get({ param: { groupId }, query: {} }));
      expect(sync.entries.find((e) => e.id === entryId)).toMatchObject({ title: '—', version: 3 });
      const entryChanges = (await history(ania, groupId)).filter((c) => c.targetId === entryId);
      expect(entryChanges.map((c) => c.kind).sort()).toEqual(['entry.create', 'entry.edit']);
      for (const change of entryChanges) {
        expect(JSON.stringify(change)).not.toContain('Zakupy');
      }
      expect((await openReports(admin)).reports).toEqual([]);
      const [logged] = await adminLog(admin, entryId);
      expect(logged).toMatchObject({ action: 'entry.redact', adminEmail: ADMIN, details: { groupId, closedReports: [open!.id] } });
      // The report keeps what was reported.
      expect(JSON.stringify(open?.target)).toContain('Zakupy ze spamem');
    });

    it('a settlement has nothing to redact; unknown entries are 404', async () => {
      const { ania, admin, groupId, aniaMemberId, bartekMemberId } = await setup();
      const settlement: NewEntry = {
        kind: 'settlement',
        id: randomUUID(),
        date: '2026-07-12',
        amount: 500,
        currency: 'PLN',
        rateToBase: '1',
        from: bartekMemberId,
        to: aniaMemberId,
        expenseId: null,
      };
      const created = await parseResponse(client(ania).groups[':groupId'].entries.$post({ param: { groupId }, json: settlement }));
      const res = await client(admin).admin.entries[':entryId'].redact.$post({ param: { entryId: created.id } });
      expect(res.status).toBe(400);
      expect(await res.json()).toEqual({ error: 'nothing_to_redact' });
      expect((await client(admin).admin.entries[':entryId'].redact.$post({ param: { entryId: randomUUID() } })).status).toBe(404);
    });

    it("redacting a member sets its name to '—', not the \"Deleted user\" marker, also in the history, and is logged", async () => {
      const { ania, admin, groupId, bartekMemberId } = await setup();
      await reportContent(ania, { kind: 'member', groupId, memberId: bartekMemberId, reason: 'harassment', details: '' });

      expect((await client(admin).admin.members[':memberId'].redact.$post({ param: { memberId: bartekMemberId } })).status).toBe(200);

      const group = await parseResponse(client(ania).groups[':groupId'].$get({ param: { groupId } }));
      expect(group.members.find((m) => m.id === bartekMemberId)).toMatchObject({ displayName: '—' });
      const join = (await history(ania, groupId)).find((c) => c.kind === 'member.join' && c.targetId === bartekMemberId);
      expect(join).toMatchObject({ after: { displayName: '—' } });
      expect((await openReports(admin)).reports).toEqual([]);
      expect((await adminLog(admin, bartekMemberId))[0]).toMatchObject({ action: 'member.redact', details: { groupId } });
    });

    it("redacting a group sets its name to '—' and the default emoji, also in the history, and is logged", async () => {
      const { ania, bartek, admin, groupId } = await setup();
      await reportContent(bartek, { kind: 'group', groupId, reason: 'illegal', details: '' });

      expect((await client(admin).admin.groups[':groupId'].redact.$post({ param: { groupId } })).status).toBe(200);

      expect(await parseResponse(client(bartek).groups[':groupId'].$get({ param: { groupId } }))).toMatchObject({ name: '—', emoji: '👥' });
      const created = (await history(ania, groupId)).find((c) => c.kind === 'group.create');
      expect(created).toMatchObject({ after: { name: '—', emoji: '👥' } });
      expect((await openReports(admin)).reports).toEqual([]);
      expect((await adminLog(admin, groupId))[0]).toMatchObject({ action: 'group.redact' });
    });

    it('only admins redact', async () => {
      const { ania, groupId, entryId, bartekMemberId } = await setup();
      expect((await client(ania).admin.entries[':entryId'].redact.$post({ param: { entryId } })).status).toBe(403);
      expect((await client(ania).admin.members[':memberId'].redact.$post({ param: { memberId: bartekMemberId } })).status).toBe(403);
      expect((await client(ania).admin.groups[':groupId'].redact.$post({ param: { groupId } })).status).toBe(403);
    });
  });

  describe('admin access', () => {
    it('only admins from the allowlist reach the admin panel; /me tells the app', async () => {
      const { ania, admin } = await setup();
      expect((await client(ania).admin.reports.$get()).status).toBe(403);
      expect((await app.request('/admin/reports')).status).toBe(401);
      expect((await client(admin).admin.reports.$get()).status).toBe(200);
      expect((await parseResponse(client(admin).me.$get())).isAdmin).toBe(true);
      expect((await parseResponse(client(ania).me.$get())).isAdmin).toBe(false);
    });

    it('non-admins cannot remove photos or block accounts', async () => {
      const { ania, bartek, receipt } = await setup();
      const remove = await client(bartek).admin.photos[':photoId'].$delete({ param: { photoId: receipt.photoId } });
      expect(remove.status).toBe(403);
      const block = await client(bartek).admin.users[':userId'].block.$post({
        param: { userId: ania.userId },
        json: { reason: '' },
      });
      expect(block.status).toBe(403);
      expect(storage.objects.has(receipt.key)).toBe(true);
    });
  });

  describe('moderation', () => {
    it('removing a reported receipt deletes it from storage, closes its reports and lists its entry as removed by report', async () => {
      const { ania, bartek, admin, groupId, entryId, receipt } = await setup();
      await report(bartek, { photoId: receipt.photoId });

      const res = await client(admin).admin.photos[':photoId'].$delete({ param: { photoId: receipt.photoId } });
      expect(res.status).toBe(200);
      expect(storage.objects.has(receipt.key)).toBe(false);
      expect((await openReports(admin)).reports).toEqual([]);
      const { receipts, removedByReport } = await parseResponse(
        client(ania).groups[':groupId'].receipts.$get({ param: { groupId } }),
      );
      expect(receipts).toEqual([]);
      expect(removedByReport).toEqual([entryId]);
      expect(
        (await client(admin).admin.photos[':photoId'].$delete({ param: { photoId: receipt.photoId } })).status,
      ).toBe(404);
    });

    it('removing a reported avatar clears it for the group and says it was removed after a report', async () => {
      const { ania, bartek, admin, groupId, bartekMemberId, avatar } = await setup();
      await report(ania, { photoId: avatar.photoId });
      await client(admin).admin.photos[':photoId'].$delete({ param: { photoId: avatar.photoId } });
      expect(await parseResponse(client(bartek).me.avatar.$get())).toEqual({ avatar: null, removedByReport: true });
      const groupAvatars = () => parseResponse(client(ania).groups[':groupId'].avatars.$get({ param: { groupId } }));
      expect(await groupAvatars()).toMatchObject({ avatars: [], removedByReport: [bartekMemberId] });

      const issued = await parseResponse(client(bartek).me.avatar.uploads.$post({ json: { contentType: 'image/jpeg', size: 1000 } }));
      storage.put(issued.upload);
      await parseResponse(client(bartek).me.avatar.$put({ json: { photoId: issued.photoId } }));
      expect((await parseResponse(client(bartek).me.avatar.$get())).removedByReport).toBe(false);
      expect((await groupAvatars()).removedByReport).toEqual([]);
    });

    it('an avatar removed without a report is not marked as removed after a report', async () => {
      const { bartek, admin, avatar } = await setup();
      await client(admin).admin.photos[':photoId'].$delete({ param: { photoId: avatar.photoId } });
      expect(await parseResponse(client(bartek).me.avatar.$get())).toEqual({ avatar: null, removedByReport: false });
    });

    it('dismissing a report closes it and keeps the photo', async () => {
      const { ania, bartek, admin, groupId, receipt } = await setup();
      await report(bartek, { photoId: receipt.photoId });
      const [open] = (await openReports(admin)).reports;
      const res = await client(admin).admin.reports[':reportId'].dismiss.$post({ param: { reportId: open!.id } });
      expect(res.status).toBe(200);
      expect((await openReports(admin)).reports).toEqual([]);
      expect(storage.objects.has(receipt.key)).toBe(true);
      const { removedByReport } = await parseResponse(client(ania).groups[':groupId'].receipts.$get({ param: { groupId } }));
      expect(removedByReport).toEqual([]);
    });
  });

  describe('blocking', () => {
    const block = (admin: Session, userId: string) =>
      client(admin).admin.users[':userId'].block.$post({ param: { userId }, json: { reason: 'repeated nudity' } });

    it('a blocked account is rejected by the API and can be unblocked', async () => {
      const { ania, admin } = await setup();
      expect((await block(admin, ania.userId)).status).toBe(200);

      // Existing sessions stop working...
      expect((await client(ania).groups.$get()).status).toBe(401);
      // ...and a new sign-in reaches only account deletion (#48).
      const blockedSession = await signIn('ania@example.com');
      expect((await client(blockedSession).groups.$get()).status).toBe(403);

      const { blocked } = await parseResponse(client(admin).admin.users.blocked.$get());
      expect(blocked).toEqual([
        expect.objectContaining({ id: ania.userId, email: 'ania@example.com', reason: 'repeated nudity', blockedBy: ADMIN }),
      ]);

      expect((await client(admin).admin.users[':userId'].block.$delete({ param: { userId: ania.userId } })).status).toBe(
        200,
      );
      const again = await signIn('ania@example.com');
      expect((await client(again).groups.$get()).status).toBe(200);
      expect((await parseResponse(client(admin).admin.users.blocked.$get())).blocked).toEqual([]);
    });

    it('a blocked account cannot upload photos or set an avatar', async () => {
      const { bartek, admin, groupId } = await setup();
      const pending = await parseResponse(
        client(bartek).me.avatar.uploads.$post({ json: { contentType: 'image/jpeg', size: 1000 } }),
      );
      await block(admin, bartek.userId);
      expect(
        (await client(bartek).me.avatar.uploads.$post({ json: { contentType: 'image/jpeg', size: 1000 } })).status,
      ).toBe(401);
      expect(
        (
          await client(bartek).groups[':groupId'].receipts.uploads.$post({
            param: { groupId },
            json: { entryId: randomUUID(), contentType: 'image/jpeg', size: 1000 },
          })
        ).status,
      ).toBe(401);
      expect((await client(bartek).me.avatar.$put({ json: { photoId: pending.photoId } })).status).toBe(401);
    });

    it('the report list shows whether the reported account is blocked', async () => {
      const { ania, bartek, admin, receipt } = await setup();
      await report(bartek, { photoId: receipt.photoId });
      await block(admin, ania.userId);
      const [open] = (await openReports(admin)).reports;
      expect(open?.reportedUser?.blocked).toBe(true);
    });

    it('admins cannot block themselves; unknown accounts are 404', async () => {
      const { admin } = await setup();
      expect((await block(admin, admin.userId)).status).toBe(400);
      expect((await block(admin, randomUUID())).status).toBe(404);
    });

    it('admins cannot block other admins (#165): 400, no block, their session keeps working', async () => {
      const { admin } = await setup();
      const other = await signIn(OTHER_ADMIN);
      const res = await block(admin, other.userId);
      expect(res.status).toBe(400);
      expect(await res.json()).toEqual({ error: 'cannot_block_admin' });
      expect((await parseResponse(client(admin).admin.users.blocked.$get())).blocked).toEqual([]);
      expect((await client(other).admin.reports.$get()).status).toBe(200);
    });
  });
});
