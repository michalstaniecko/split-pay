import { randomUUID } from 'node:crypto';
import { asc } from 'drizzle-orm';
import { parseResponse } from 'hono/client';
import { describe, expect, it } from 'vitest';
import { createTestApp } from '../test/app';
import { testDb } from '../test/db';
import { adminActions } from './db/schema';

type Session = { cookie: string; userId: string };

const ADMIN = 'moderator@example.com';
const OTHER_ADMIN = 'second-moderator@example.com';

/** The whole log, oldest first, without the generated id. */
const log = async () =>
  (await testDb.db.select().from(adminActions).orderBy(asc(adminActions.createdAt))).map(({ id: _id, ...row }) => row);

describe('admin action log (#166)', () => {
  const { signIn, client, uploadReceipt } = createTestApp({ adminEmails: [ADMIN, OTHER_ADMIN] });

  /** Ania's group with a receipt photo of hers, which she reported. */
  async function setup() {
    const ania = await signIn('ania@example.com');
    const admin = await signIn(ADMIN);
    const group = await parseResponse(
      client(ania).groups.$post({
        json: { id: randomUUID(), name: 'Mazury', emoji: '⛵', color: '#1E88E5', baseCurrency: 'PLN', startDate: null, endDate: null },
      }),
    );
    const receipt = await uploadReceipt(ania, group.id, randomUUID());
    await parseResponse(client(ania).reports.$post({ json: { photoId: receipt.photoId, reason: 'spam' } }));
    const [report] = (await parseResponse(client(admin).admin.reports.$get())).reports;
    if (!report) throw new Error('no open report');
    return { ania, admin, groupId: group.id, photoId: receipt.photoId, reportId: report.id };
  }

  const block = (admin: Session, userId: string) =>
    client(admin).admin.users[':userId'].block.$post({ param: { userId }, json: { reason: 'repeated nudity' } });
  const unblock = (admin: Session, userId: string) =>
    client(admin).admin.users[':userId'].block.$delete({ param: { userId } });

  it('dismissing a report is logged', async () => {
    const { admin, reportId } = await setup();
    await parseResponse(client(admin).admin.reports[':reportId'].dismiss.$post({ param: { reportId } }));
    expect(await log()).toEqual([
      { adminEmail: ADMIN, action: 'report.dismiss', targetId: reportId, details: {}, createdAt: expect.any(Date) },
    ]);
  });

  it('removing a photo is logged with what it was and the reports it closed, also without a report', async () => {
    const { ania, admin, groupId, photoId, reportId } = await setup();
    await parseResponse(client(admin).admin.photos[':photoId'].$delete({ param: { photoId } }));
    const unreported = await uploadReceipt(ania, groupId, randomUUID());
    await parseResponse(client(admin).admin.photos[':photoId'].$delete({ param: { photoId: unreported.photoId } }));

    const details = { kind: 'receipt', uploadedBy: ania.userId, groupId, entryId: expect.any(String) };
    expect(await log()).toEqual([
      expect.objectContaining({
        adminEmail: ADMIN,
        action: 'photo.delete',
        targetId: photoId,
        details: { ...details, closedReports: [reportId] },
      }),
      expect.objectContaining({
        adminEmail: ADMIN,
        action: 'photo.delete',
        targetId: unreported.photoId,
        details: { ...details, closedReports: [] },
      }),
    ]);
  });

  it('unblocking keeps the earlier block: who blocked, why and when', async () => {
    const { ania, admin } = await setup();
    const other = await signIn(OTHER_ADMIN);
    expect((await block(admin, ania.userId)).status).toBe(200);
    const [blocked] = (await parseResponse(client(admin).admin.users.blocked.$get())).blocked;
    expect((await unblock(other, ania.userId)).status).toBe(200);

    expect(await log()).toEqual([
      expect.objectContaining({
        adminEmail: ADMIN,
        action: 'user.block',
        targetId: ania.userId,
        details: { email: 'ania@example.com', reason: 'repeated nudity' },
      }),
      expect.objectContaining({
        adminEmail: OTHER_ADMIN,
        action: 'user.unblock',
        targetId: ania.userId,
        details: {
          email: 'ania@example.com',
          block: { reason: 'repeated nudity', blockedBy: ADMIN, blockedAt: blocked?.blockedAt },
        },
      }),
    ]);
  });

  it('granting and revoking ad-free are logged, the revoke with the grant it removed', async () => {
    const { ania, admin } = await setup();
    const expiresAt = '2099-01-01T00:00:00.000Z';
    await parseResponse(client(admin).admin.users['ad-free'].$post({ json: { email: 'ania@example.com', expiresAt } }));
    await parseResponse(client(admin).admin.users[':userId']['ad-free'].$delete({ param: { userId: ania.userId } }));

    expect(await log()).toEqual([
      expect.objectContaining({
        adminEmail: ADMIN,
        action: 'entitlement.grant',
        targetId: ania.userId,
        details: { entitlement: 'ad_free', email: 'ania@example.com', expiresAt },
      }),
      expect.objectContaining({
        adminEmail: ADMIN,
        action: 'entitlement.revoke',
        targetId: ania.userId,
        details: { entitlement: 'ad_free', grant: { grantedBy: ADMIN, grantedAt: expect.any(String), expiresAt } },
      }),
    ]);
  });

  it('refused or failed actions write nothing; reading the admin panel writes nothing', async () => {
    const { admin } = await setup();
    const other = await signIn(OTHER_ADMIN);
    await client(admin).admin.reports.$get();
    await client(admin).admin.users.blocked.$get();
    await client(admin).admin.users['ad-free'].$get();
    expect((await block(admin, admin.userId)).status).toBe(400);
    expect((await block(admin, other.userId)).status).toBe(400);
    expect((await block(admin, randomUUID())).status).toBe(404);
    expect((await client(admin).admin.reports[':reportId'].dismiss.$post({ param: { reportId: randomUUID() } })).status).toBe(
      404,
    );
    expect((await client(admin).admin.photos[':photoId'].$delete({ param: { photoId: randomUUID() } })).status).toBe(404);
    expect(
      (await client(admin).admin.users['ad-free'].$post({ json: { email: 'nobody@example.com', expiresAt: null } })).status,
    ).toBe(404);
    expect(await log()).toEqual([]);
  });
});
