import { randomUUID } from 'node:crypto';
import {
  type Change,
  type GroupReportRequest,
  type GroupReportTarget,
  MODERATED_GROUP_EMOJI,
  MODERATED_GROUP_NAME,
  MODERATED_MEMBER_NAME,
  type NewEntry,
} from '@split-pay/shared';
import { parseResponse } from 'hono/client';
import { describe, expect, it } from 'vitest';
import { createTestApp } from '../test/app';

type Session = { cookie: string; userId: string };

const ADMIN = 'moderator@example.com';

describe('reporting entries, members and groups (#220)', () => {
  const { signIn, client, uploadReceipt } = createTestApp({ adminEmails: [ADMIN] });

  /**
   * Ania's group "Mazury" which Bartek joined, with Ania's expense "Zakupy" and
   * Zenek, a member without an account Ania added. Celina has her own group.
   */
  async function setup() {
    const ania = await signIn('ania@example.com');
    const bartek = await signIn('bartek@example.com');
    const celina = await signIn('celina@example.com');
    const admin = await signIn(ADMIN);
    const createGroup = (session: Session, name: string) =>
      parseResponse(
        client(session).groups.$post({
          json: { id: randomUUID(), name, emoji: '⛵', color: '#1E88E5', baseCurrency: 'PLN', startDate: null, endDate: null },
        }),
      );
    const group = await createGroup(ania, 'Mazury');
    const groupId = group.id;
    const { token } = await parseResponse(client(ania).groups[':groupId'].link.$get({ param: { groupId } }));
    const { memberId: bartekMemberId } = await parseResponse(client(bartek).links[':token'].join.$post({ param: { token } }));
    const zenek = await parseResponse(
      client(ania).groups[':groupId'].members.$post({ param: { groupId }, json: { id: randomUUID(), displayName: 'Zenek' } }),
    );
    const expense = (owner: string): NewEntry => ({
      kind: 'expense',
      id: randomUUID(),
      date: '2026-07-11',
      title: 'Zakupy',
      amount: 12_000,
      currency: 'PLN',
      rateToBase: '1',
      category: 'groceries',
      receiptPhotoId: null,
      payers: [{ memberId: owner, amount: 12_000 }],
      split: { mode: 'equal', memberIds: [owner] },
    });
    const entry = await parseResponse(
      client(ania).groups[':groupId'].entries.$post({ param: { groupId }, json: expense(group.ownerMemberId) }),
    );
    const celinasGroup = await createGroup(celina, 'Tatry');
    const celinasEntry = await parseResponse(
      client(celina).groups[':groupId'].entries.$post({
        param: { groupId: celinasGroup.id },
        json: expense(celinasGroup.ownerMemberId),
      }),
    );
    return {
      ania,
      bartek,
      celina,
      admin,
      groupId,
      ownerMemberId: group.ownerMemberId,
      bartekMemberId,
      zenekId: zenek.id,
      entry,
      celinasGroupId: celinasGroup.id,
      celinasEntryId: celinasEntry.id,
    };
  }

  const report = (session: Session, groupId: string, target: GroupReportTarget, body: Partial<GroupReportRequest> = {}) =>
    client(session).groups[':groupId'].reports.$post({
      param: { groupId },
      json: { target, reason: 'harassment', ...body } as GroupReportRequest,
    });
  const openReports = async (admin: Session) => (await parseResponse(client(admin).admin.reports.$get())).reports;
  const history = async (session: Session, groupId: string) =>
    (await parseResponse(client(session).groups[':groupId'].changes.$get({ param: { groupId }, query: {} }))) as Change[];
  const adminLog = async (admin: Session) => (await parseResponse(client(admin).admin.actions.$get({ query: {} }))).actions;
  const remove = (admin: Session, reportId: string) =>
    client(admin).admin.reports[':reportId'].remove.$post({ param: { reportId } });

  describe('reporting', () => {
    it('a member reports an entry, a member and the group; admins see what each said and who is behind it', async () => {
      const { ania, bartek, admin, groupId, entry, zenekId, bartekMemberId } = await setup();

      const res = await report(bartek, groupId, { kind: 'entry', entryId: entry.id }, { details: 'insult in the title' });
      expect(res.status).toBe(201);
      expect(await res.json()).toEqual({ reported: true });
      expect((await report(bartek, groupId, { kind: 'member', memberId: zenekId })).status).toBe(201);
      expect((await report(ania, groupId, { kind: 'member', memberId: bartekMemberId })).status).toBe(201);
      expect((await report(bartek, groupId, { kind: 'group' }, { reason: 'spam' })).status).toBe(201);

      const reports = await openReports(admin);
      expect(reports).toEqual([
        expect.objectContaining({
          kind: 'entry',
          groupId,
          targetId: entry.id,
          reason: 'harassment',
          details: 'insult in the title',
          snapshot: { entryKind: 'expense', title: 'Zakupy' },
          reporter: { id: bartek.userId, email: 'bartek@example.com' },
          reportedUser: expect.objectContaining({ id: ania.userId, blocked: false }),
        }),
        // A member without an account: whoever gave it the name.
        expect.objectContaining({
          kind: 'member',
          targetId: zenekId,
          snapshot: { displayName: 'Zenek' },
          reportedUser: expect.objectContaining({ id: ania.userId }),
        }),
        // A member with an account: that account.
        expect.objectContaining({
          kind: 'member',
          targetId: bartekMemberId,
          reportedUser: expect.objectContaining({ id: bartek.userId }),
        }),
        expect.objectContaining({
          kind: 'group',
          groupId,
          targetId: groupId,
          reason: 'spam',
          snapshot: { name: 'Mazury', emoji: '⛵' },
          reportedUser: expect.objectContaining({ id: ania.userId }),
        }),
      ]);
    });

    it("a renamed member is answered for by whoever renamed it, and the admin sees the name as reported", async () => {
      const { ania, bartek, admin, groupId, zenekId } = await setup();
      await parseResponse(
        client(bartek).groups[':groupId'].members[':memberId'].$patch({
          param: { groupId, memberId: zenekId },
          json: { displayName: 'Zenek the Rude' },
        }),
      );
      await report(ania, groupId, { kind: 'member', memberId: zenekId });
      await parseResponse(
        client(ania).groups[':groupId'].members[':memberId'].$patch({
          param: { groupId, memberId: zenekId },
          json: { displayName: 'Zenek' },
        }),
      );
      expect(await openReports(admin)).toEqual([
        expect.objectContaining({
          snapshot: { displayName: 'Zenek the Rude' },
          reportedUser: expect.objectContaining({ id: bartek.userId }),
        }),
      ]);
    });

    it('reporting the same content twice keeps one open report', async () => {
      const { bartek, admin, groupId, entry } = await setup();
      await report(bartek, groupId, { kind: 'entry', entryId: entry.id });
      expect((await report(bartek, groupId, { kind: 'entry', entryId: entry.id }, { reason: 'spam' })).status).toBe(201);
      expect(await openReports(admin)).toHaveLength(1);
    });

    it("can't report in a group the reporter isn't in, nor another group's content (404, existence not revealed)", async () => {
      const { bartek, celina, admin, groupId, entry, zenekId, celinasEntryId, celinasGroupId } = await setup();
      expect((await report(celina, groupId, { kind: 'group' })).status).toBe(404);
      expect((await report(celina, groupId, { kind: 'entry', entryId: entry.id })).status).toBe(404);
      expect((await report(celina, celinasGroupId, { kind: 'member', memberId: zenekId })).status).toBe(404);
      expect((await report(bartek, groupId, { kind: 'entry', entryId: celinasEntryId })).status).toBe(404);
      expect((await report(bartek, groupId, { kind: 'member', memberId: randomUUID() })).status).toBe(404);
      expect((await report(bartek, randomUUID(), { kind: 'group' })).status).toBe(404);
      expect(await openReports(admin)).toEqual([]);
    });

    it('works in an archived group', async () => {
      const { ania, bartek, admin, groupId, entry } = await setup();
      await parseResponse(client(ania).groups[':groupId'].archive.$put({ param: { groupId } }));
      expect((await report(bartek, groupId, { kind: 'entry', entryId: entry.id })).status).toBe(201);
      expect((await report(bartek, groupId, { kind: 'group' })).status).toBe(201);
      expect(await openReports(admin)).toHaveLength(2);
    });
  });

  describe('moderation', () => {
    it('removing a reported entry soft-deletes it, closes its reports and is logged', async () => {
      const { ania, bartek, admin, groupId, entry } = await setup();
      await report(bartek, groupId, { kind: 'entry', entryId: entry.id });
      await report(ania, groupId, { kind: 'entry', entryId: entry.id });
      const [first, second] = await openReports(admin);

      expect((await remove(admin, first!.id)).status).toBe(200);
      expect(await openReports(admin)).toEqual([]);
      const live = await parseResponse(client(ania).groups[':groupId'].entries.$get({ param: { groupId } }));
      expect(live).toEqual([]);
      const [deletion] = await history(ania, groupId);
      expect(deletion).toMatchObject({ kind: 'entry.delete', targetId: entry.id, actorMemberId: null });
      const [logged] = await adminLog(admin);
      expect(logged).toMatchObject({
        action: 'entry.delete',
        adminEmail: ADMIN,
        targetId: entry.id,
        details: { groupId, title: 'Zakupy', closedReports: expect.arrayContaining([first!.id, second!.id]) },
      });
    });

    it('removing a reported member name replaces it with the placeholder, in the history too', async () => {
      const { ania, bartek, admin, groupId, zenekId } = await setup();
      await report(bartek, groupId, { kind: 'member', memberId: zenekId });
      const [open] = await openReports(admin);
      expect((await remove(admin, open!.id)).status).toBe(200);

      const group = await parseResponse(client(ania).groups[':groupId'].$get({ param: { groupId } }));
      expect(group.members.find((m) => m.id === zenekId)?.displayName).toBe(MODERATED_MEMBER_NAME);
      const [rename] = await history(ania, groupId);
      expect(rename).toMatchObject({
        kind: 'member.rename',
        actorMemberId: null,
        before: { displayName: 'Zenek' },
        after: { displayName: MODERATED_MEMBER_NAME },
      });
      expect((await adminLog(admin))[0]).toMatchObject({ action: 'member.rename', targetId: zenekId });
    });

    it('removing a reported group name gives it the placeholder name and the default emoji, archived or not', async () => {
      const { ania, bartek, admin, groupId } = await setup();
      await report(bartek, groupId, { kind: 'group' });
      await parseResponse(client(ania).groups[':groupId'].archive.$put({ param: { groupId } }));
      const [open] = await openReports(admin);
      expect((await remove(admin, open!.id)).status).toBe(200);

      const group = await parseResponse(client(bartek).groups[':groupId'].$get({ param: { groupId } }));
      expect(group).toMatchObject({ name: MODERATED_GROUP_NAME, emoji: MODERATED_GROUP_EMOJI });
      expect((await adminLog(admin))[0]).toMatchObject({
        action: 'group.rename',
        targetId: groupId,
        details: { name: 'Mazury', emoji: '⛵' },
      });
    });

    it('removes an entry in an archived group', async () => {
      const { ania, bartek, admin, groupId, entry } = await setup();
      await report(bartek, groupId, { kind: 'entry', entryId: entry.id });
      await parseResponse(client(ania).groups[':groupId'].archive.$put({ param: { groupId } }));
      const [open] = await openReports(admin);
      expect((await remove(admin, open!.id)).status).toBe(200);
      expect(await parseResponse(client(ania).groups[':groupId'].entries.$get({ param: { groupId } }))).toEqual([]);
    });

    it('removes a reported photo by its report as well', async () => {
      const { ania, bartek, admin, groupId } = await setup();
      const receipt = await uploadReceipt(ania, groupId, randomUUID());
      await parseResponse(client(bartek).reports.$post({ json: { photoId: receipt.photoId, reason: 'sexual', details: '' } }));
      const [open] = await openReports(admin);
      expect(open).toMatchObject({ kind: 'receipt', photo: { id: receipt.photoId } });
      expect((await remove(admin, open!.id)).status).toBe(200);
      expect(await openReports(admin)).toEqual([]);
      expect((await adminLog(admin))[0]).toMatchObject({ action: 'photo.delete', targetId: receipt.photoId });
    });

    it('dismissing a group report keeps the content', async () => {
      const { ania, bartek, admin, groupId } = await setup();
      await report(bartek, groupId, { kind: 'group' });
      const [open] = await openReports(admin);
      const res = await client(admin).admin.reports[':reportId'].dismiss.$post({ param: { reportId: open!.id } });
      expect(res.status).toBe(200);
      expect(await openReports(admin)).toEqual([]);
      expect((await parseResponse(client(ania).groups[':groupId'].$get({ param: { groupId } }))).name).toBe('Mazury');
      expect((await adminLog(admin))[0]).toMatchObject({ action: 'report.dismiss', targetId: open!.id });
    });

    it('the reported account can be blocked from a member report', async () => {
      const { ania, bartek, admin, groupId, bartekMemberId } = await setup();
      await report(ania, groupId, { kind: 'member', memberId: bartekMemberId });
      const [open] = await openReports(admin);
      const userId = open!.reportedUser!.id;
      await parseResponse(client(admin).admin.users[':userId'].block.$post({ param: { userId }, json: { reason: 'name' } }));
      expect((await client(bartek).groups.$get()).status).toBe(401);
    });

    it('only admins remove; unknown reports are 404', async () => {
      const { bartek, admin, groupId } = await setup();
      await report(bartek, groupId, { kind: 'group' });
      const [open] = await openReports(admin);
      expect((await remove(bartek, open!.id)).status).toBe(403);
      expect((await remove(admin, randomUUID())).status).toBe(404);
    });
  });
});
