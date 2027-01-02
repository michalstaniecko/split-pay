import { randomUUID } from 'node:crypto';
import type { Entitlement } from '@split-pay/shared';
import { parseResponse } from 'hono/client';
import { describe, expect, expectTypeOf, it } from 'vitest';
import { createTestApp } from '../test/app';
import { testDb } from '../test/db';
import { userEntitlements } from './db/schema';

const ADMIN = 'moderator@example.com';

describe('entitlements: ad-free in /me and admin grant/revoke (#134)', () => {
  const { app, signIn, client, json } = createTestApp({ adminEmails: [ADMIN] });

  type Session = { cookie: string; userId: string };

  const me = (session: Session) => parseResponse(client(session).me.$get());
  const listAdFree = (session: Session) => parseResponse(client(session).admin.users['ad-free'].$get());
  const revoke = (session: Session, userId: string) =>
    client(session).admin.users[':userId']['ad-free'].$delete({ param: { userId } });
  const grant = (session: Session, json: { email: string; expiresAt?: string | null }) =>
    client(session).admin.users['ad-free'].$post({ json });

  it('/me has no entitlements by default; the other fields are unchanged', async () => {
    const ania = await signIn('ania@example.com');
    const body = await me(ania);
    // The typed client (`@split-pay/api/client`) infers the new field.
    expectTypeOf(body.entitlements).toEqualTypeOf<Entitlement[]>();
    expect(body).toEqual({
      id: ania.userId,
      email: 'ania@example.com',
      name: expect.any(String),
      isAdmin: false,
      blocked: false,
      entitlements: [],
      premium: { access: 'none', endsAt: null, trialAvailable: true },
    });
  });

  it('an admin grants ad-free by email, trimmed and in any case; /me then has ad_free', async () => {
    const ania = await signIn('ania@example.com');
    const admin = await signIn(ADMIN);

    const res = await grant(admin, { email: '  Ania@Example.COM ' });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ adFree: true, userId: ania.userId });
    expect((await me(ania)).entitlements).toEqual(['ad_free']);
    expect((await me(admin)).entitlements).toEqual([]);
  });

  it('granting to an unknown email is 404; an expiry now or in the past is 400', async () => {
    const ania = await signIn('ania@example.com');
    const admin = await signIn(ADMIN);

    const unknown = await grant(admin, { email: 'nobody@example.com' });
    expect(unknown.status).toBe(404);
    expect(await unknown.json()).toEqual({ error: 'not_found' });

    const past = await grant(admin, { email: 'ania@example.com', expiresAt: '2020-01-01T00:00:00.000Z' });
    expect(past.status).toBe(400);
    expect(await past.json()).toEqual({ error: 'expires_in_past' });
    expect((await me(ania)).entitlements).toEqual([]);
  });

  it('re-granting replaces the admin grant, e.g. its expiry; the list shows it once', async () => {
    const ania = await signIn('ania@example.com');
    const admin = await signIn(ADMIN);

    await parseResponse(grant(admin, { email: 'ania@example.com', expiresAt: '2099-01-01T00:00:00.000Z' }));
    await parseResponse(grant(admin, { email: 'ania@example.com', expiresAt: null }));

    expect((await listAdFree(admin)).adFree).toEqual([
      {
        id: ania.userId,
        email: 'ania@example.com',
        name: expect.any(String),
        source: 'admin',
        grantedBy: ADMIN,
        grantedAt: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T/),
        expiresAt: null,
        active: true,
      },
    ]);
    expect((await me(ania)).entitlements).toEqual(['ad_free']);
  });

  it('an expired grant is not in /me but is listed as inactive, oldest grant first', async () => {
    const ania = await signIn('ania@example.com');
    const bartek = await signIn('bartek@example.com');
    const admin = await signIn(ADMIN);
    await testDb.db.insert(userEntitlements).values({
      userId: ania.userId,
      entitlement: 'ad_free',
      source: 'admin',
      grantedBy: ADMIN,
      grantedAt: new Date('2025-01-01T00:00:00.000Z'),
      expiresAt: new Date('2026-01-01T00:00:00.000Z'),
    });
    await parseResponse(grant(admin, { email: 'bartek@example.com', expiresAt: '2099-01-01T00:00:00.000Z' }));

    expect((await me(ania)).entitlements).toEqual([]);
    expect((await listAdFree(admin)).adFree).toEqual([
      expect.objectContaining({
        id: ania.userId,
        grantedAt: '2025-01-01T00:00:00.000Z',
        expiresAt: '2026-01-01T00:00:00.000Z',
        active: false,
      }),
      expect.objectContaining({ id: bartek.userId, expiresAt: '2099-01-01T00:00:00.000Z', active: true }),
    ]);
  });

  it('revoking removes only the admin grant; a purchase keeps ad-free active', async () => {
    const ania = await signIn('ania@example.com');
    const bartek = await signIn('bartek@example.com');
    const admin = await signIn(ADMIN);
    await parseResponse(grant(admin, { email: 'ania@example.com' }));
    await parseResponse(grant(admin, { email: 'bartek@example.com' }));
    await testDb.db.insert(userEntitlements).values({
      userId: ania.userId,
      entitlement: 'ad_free',
      source: 'purchase',
      grantedBy: 'revenuecat:tx-1',
      // Clearly after the admin grants: same-millisecond timestamps would make the order a tie.
      grantedAt: new Date(Date.now() + 60_000),
    });

    expect(await parseResponse(revoke(admin, ania.userId))).toEqual({ adFree: true });
    expect((await me(ania)).entitlements).toEqual(['ad_free']);
    expect((await listAdFree(admin)).adFree).toEqual([
      expect.objectContaining({ id: bartek.userId, source: 'admin' }),
      expect.objectContaining({ id: ania.userId, source: 'purchase', grantedBy: 'revenuecat:tx-1' }),
    ]);

    expect(await parseResponse(revoke(admin, bartek.userId))).toEqual({ adFree: false });
    expect((await me(bartek)).entitlements).toEqual([]);
  });

  it('revoking with an invalid user id is 404', async () => {
    const admin = await signIn(ADMIN);
    expect((await revoke(admin, 'not-a-uuid')).status).toBe(404);
  });

  it('revoking for an unknown but valid user id answers like unblocking: 200, nothing held', async () => {
    const admin = await signIn(ADMIN);
    const unknown = randomUUID();
    const unblock = await client(admin).admin.users[':userId'].block.$delete({ param: { userId: unknown } });
    expect(unblock.status).toBe(200);
    const res = await revoke(admin, unknown);
    expect(res.status).toBe(unblock.status);
    expect(await res.json()).toEqual({ adFree: false });
  });

  it('non-admins get 403 and signed-out callers 401 on all three endpoints', async () => {
    const ania = await signIn('ania@example.com');
    expect((await client(ania).admin.users['ad-free'].$get()).status).toBe(403);
    expect((await grant(ania, { email: 'ania@example.com' })).status).toBe(403);
    expect((await revoke(ania, ania.userId)).status).toBe(403);

    expect((await app.request('/admin/users/ad-free')).status).toBe(401);
    expect((await app.request('/admin/users/ad-free', json({ email: 'ania@example.com' }))).status).toBe(401);
    expect((await app.request(`/admin/users/${ania.userId}/ad-free`, { method: 'DELETE' })).status).toBe(401);
    expect((await me(ania)).entitlements).toEqual([]);
  });

  it('an admin can grant ad-free to themselves', async () => {
    const admin = await signIn(ADMIN);
    await parseResponse(grant(admin, { email: ADMIN }));
    expect((await me(admin)).entitlements).toEqual(['ad_free']);
  });

  it("deleting the account removes the user's entitlements", async () => {
    const ania = await signIn('ania@example.com');
    const admin = await signIn(ADMIN);
    await parseResponse(grant(admin, { email: 'ania@example.com' }));

    await parseResponse(client(ania).me.$delete({ json: {} }));

    expect((await listAdFree(admin)).adFree).toEqual([]);
  });
});
