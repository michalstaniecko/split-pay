import { randomUUID } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { parseResponse } from 'hono/client';
import { describe, expect, it, vi } from 'vitest';
import { createTestApp } from '../test/app';
import { testDb } from '../test/db';
import { userEntitlements } from './db/schema';
import type { PremiumPurchase, PurchaseProvider } from './premium/purchase-provider';

const WEBHOOK_SECRET = 'a-webhook-secret-of-32-characters!';
const DAY_MS = 24 * 60 * 60 * 1000;
const lifetime: PremiumPurchase = {
  reference: 'revenuecat:tabwick_premium',
  purchasedAt: new Date('2027-01-02T08:00:00.000Z'),
  expiresAt: null,
};

/** The store's side: what each User has bought. */
function fakeStore() {
  const purchases = new Map<string, PremiumPurchase>();
  const provider = {
    premiumPurchaseOf: vi.fn<PurchaseProvider['premiumPurchaseOf']>(async (userId) => purchases.get(userId) ?? null),
    forget: vi.fn<PurchaseProvider['forget']>(async () => {}),
  };
  return { purchases, provider };
}

function setup(options: Parameters<typeof createTestApp>[0] = {}) {
  const { purchases, provider } = fakeStore();
  const testApp = createTestApp({
    premiumSales: { provider, webhookAuthorization: WEBHOOK_SECRET },
    adminEmails: ['admin@example.com'],
    ...options,
  });
  const { app, client, json } = testApp;
  type Session = { cookie: string; userId: string };
  return {
    ...testApp,
    purchases,
    provider,
    me: (session: Session) => parseResponse(client(session).me.$get()),
    startTrial: (session: Session) => client(session).me.premium.trial.$post(),
    sync: (session: Session) => client(session).me.premium.sync.$post(),
    webhook: (event: unknown, authorization = WEBHOOK_SECRET) =>
      app.request('/webhooks/revenuecat', json({ api_version: '1.0', event }, { authorization })),
    /** What the premium gate of receipt reading answers, without a photo to read: 402 or 404. */
    readReceipt: async (session: Session) => {
      const group = await parseResponse(
        client(session).groups.$post({
          json: { id: randomUUID(), name: 'Kreta', emoji: '🏖️', color: '#1E88E5', baseCurrency: 'PLN', startDate: null, endDate: null },
        }),
      );
      return client(session).groups[':groupId'].receipts[':photoId'].reading.$post({
        param: { groupId: group.id, photoId: randomUUID() },
        json: { language: 'pl', currency: 'PLN' },
      });
    },
  };
}
const receiptReader = { read: vi.fn() };

describe('premium access (ADR-0037)', () => {
  it('keeps receipt reading for people with premium access', async () => {
    const { signIn, readReceipt, startTrial } = setup({ receiptReader });
    const ania = await signIn();
    const refused = await readReceipt(ania);
    expect([refused.status, await refused.json()]).toEqual([402, { error: 'premium_required' }]);
    expect((await startTrial(ania)).status).toBe(200);
    expect((await readReceipt(ania)).status).toBe(404);
  });

  it('has no premium without a configured store: features are free and nothing can be bought', async () => {
    const { client, signIn } = createTestApp({ receiptReader });
    const ania = await signIn();
    expect(await parseResponse(client().flags.$get())).toMatchObject({ premium: false });
    expect((await client(ania).me.premium.trial.$post()).status).toBe(503);
    expect((await client(ania).me.premium.sync.$post()).status).toBe(503);
    const reading = await setup({ receiptReader, premiumSales: undefined as never }).readReceipt(ania);
    expect(reading.status).toBe(404);
  });

  it('gives each account one 14-day trial', async () => {
    const { client, signIn, me, startTrial } = setup();
    const ania = await signIn();
    expect(await parseResponse(client().flags.$get())).toMatchObject({ premium: true });
    expect((await me(ania)).premium).toEqual({ access: 'none', endsAt: null, trialAvailable: true });

    const before = Date.now();
    const started = await parseResponse(startTrial(ania));
    expect(started).toMatchObject({ access: 'trial', trialAvailable: false });
    expect(Math.round((Date.parse((started as { endsAt: string }).endsAt) - before) / DAY_MS)).toBe(14);
    expect(await me(ania)).toMatchObject({ entitlements: ['premium'], premium: started });

    const again = await startTrial(ania);
    expect([again.status, await again.json()]).toEqual([409, { error: 'trial_already_used' }]);

    await testDb.db
      .update(userEntitlements)
      .set({ expiresAt: new Date(Date.now() - 1000) })
      .where(eq(userEntitlements.userId, ania.userId));
    expect(await me(ania)).toMatchObject({
      entitlements: [],
      premium: { access: 'none', endsAt: null, trialAvailable: false },
    });
    expect((await startTrial(ania)).status).toBe(409);
  });

  it('gives access for good right after a purchase, and takes it back after a refund', async () => {
    const { signIn, me, sync, webhook, purchases } = setup();
    const ania = await signIn();
    purchases.set(ania.userId, lifetime);
    expect(await parseResponse(sync(ania))).toEqual({ access: 'purchased', endsAt: null, trialAvailable: true });
    expect((await me(ania)).entitlements).toEqual(['premium']);

    purchases.delete(ania.userId);
    expect((await webhook({ type: 'CANCELLATION', app_user_id: ania.userId })).status).toBe(200);
    expect((await me(ania)).entitlements).toEqual([]);
  });

  it('keeps the access when the store cannot be asked', async () => {
    const errorReporter = { capture: vi.fn(), captureJob: vi.fn(), captureDbConnection: vi.fn() };
    const { signIn, me, sync, webhook, purchases, provider } = setup({ errorReporter });
    const ania = await signIn();
    purchases.set(ania.userId, lifetime);
    await sync(ania);
    provider.premiumPurchaseOf.mockRejectedValue(new Error('RevenueCat is down'));
    expect((await sync(ania)).status).toBe(502);
    expect((await webhook({ app_user_id: ania.userId })).status).toBe(502);
    expect((await me(ania)).premium.access).toBe('purchased');
    expect(errorReporter.captureJob).toHaveBeenCalledTimes(2);
  });

  it('moves a purchase restored on another account', async () => {
    const { signIn, me, sync, webhook, purchases } = setup();
    const ania = await signIn();
    const bartek = await signIn('bartek@example.com');
    purchases.set(ania.userId, lifetime);
    await sync(ania);
    purchases.delete(ania.userId);
    purchases.set(bartek.userId, lifetime);
    await webhook({ type: 'TRANSFER', transferred_from: [ania.userId, '$RCAnonymousID:1'], transferred_to: [bartek.userId] });
    expect((await me(ania)).premium.access).toBe('none');
    expect((await me(bartek)).premium.access).toBe('purchased');
  });

  it('takes webhooks only with the secret, and ignores accounts it does not have', async () => {
    const { webhook, provider } = setup();
    expect((await webhook({ app_user_id: randomUUID() }, 'wrong')).status).toBe(401);
    expect((await webhook({ app_user_id: randomUUID() })).status).toBe(200);
    expect((await webhook({ type: 'TEST', app_user_id: '$RCAnonymousID:1' })).status).toBe(200);
    expect(provider.premiumPurchaseOf).not.toHaveBeenCalled();
    const { app, json } = createTestApp();
    expect((await app.request('/webhooks/revenuecat', json({ event: {} }))).status).toBe(404);
  });

  it('has the store forget a deleted account, which is deleted even when that fails', async () => {
    const { client, signIn, provider } = setup();
    const ania = await signIn();
    provider.forget.mockRejectedValue(new Error('RevenueCat is down'));
    expect((await client(ania).me.$delete({ json: { removeName: false } })).status).toBe(200);
    expect(provider.forget).toHaveBeenCalledWith(ania.userId);
  });
});

describe('premium access in the admin panel', () => {
  it('grants and revokes access by email, logs both, and lists no trials', async () => {
    const { client, signIn, me, startTrial } = setup();
    const admin = await signIn('admin@example.com');
    const ania = await signIn();
    const bartek = await signIn('bartek@example.com');
    await startTrial(bartek);
    const premium = client(admin).admin.premium;

    await parseResponse(premium.$post({ json: { email: 'Ania@example.com', expiresAt: null } }));
    expect((await me(ania)).premium).toEqual({ access: 'granted', endsAt: null, trialAvailable: true });
    expect((await parseResponse(premium.$get())).premium).toMatchObject([
      { email: 'ania@example.com', source: 'admin', grantedBy: 'admin@example.com', active: true },
    ]);

    expect(await parseResponse(premium[':userId'].$delete({ param: { userId: ania.userId } }))).toEqual({ revoked: true });
    expect((await me(ania)).premium.access).toBe('none');
    const { actions } = await parseResponse(client(admin).admin.actions.$get({ query: {} }));
    expect(actions.map((a) => [a.action, a.details.entitlement])).toEqual([
      ['entitlement.revoke', 'premium'],
      ['entitlement.grant', 'premium'],
    ]);
  });

  it('refuses unknown emails, past dates and people who are not admins', async () => {
    const { client, signIn } = setup();
    const admin = await signIn('admin@example.com');
    const ania = await signIn();
    const grant = (email: string, expiresAt: string | null) =>
      client(admin).admin.premium.$post({ json: { email, expiresAt } });
    expect((await grant('nobody@example.com', null)).status).toBe(404);
    expect((await grant('ania@example.com', '2020-01-01T00:00:00.000Z')).status).toBe(400);
    expect((await client(ania).admin.premium.$get()).status).toBe(403);
  });
});
