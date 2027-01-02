import { describe, expect, it, vi } from 'vitest';
import { revenueCatFromEnv, revenueCatPurchases } from './revenuecat';

const USER = '00000000-0000-4000-8000-0000000000a1';
const answering = (body: unknown, status = 200) =>
  vi.fn(async (_url: string, _init: RequestInit) => new Response(JSON.stringify(body), { status }));
const customer = (entitlements: unknown) => ({ request_date: '2027-01-02T08:00:00Z', subscriber: { entitlements } });

describe('RevenueCat purchases', () => {
  it('reads a lifetime purchase of premium', async () => {
    const fetch = answering(
      customer({
        premium: {
          expires_date: null,
          grace_period_expires_date: null,
          product_identifier: 'tabwick_premium',
          purchase_date: '2027-01-02T07:59:00Z',
        },
      }),
    );
    expect(await revenueCatPurchases({ secretKey: 'sk_test', fetch }).premiumPurchaseOf(USER)).toEqual({
      reference: 'revenuecat:tabwick_premium',
      purchasedAt: new Date('2027-01-02T07:59:00Z'),
      expiresAt: null,
    });
    const [url, init] = fetch.mock.calls[0]!;
    expect(url).toBe(`https://api.revenuecat.com/v1/subscribers/${USER}`);
    expect(init).toMatchObject({ method: 'GET', headers: { authorization: 'Bearer sk_test' } });
  });

  it('finds nothing for a customer without premium', async () => {
    const provider = revenueCatPurchases({ secretKey: 'sk_test', fetch: answering(customer({})) });
    expect(await provider.premiumPurchaseOf(USER)).toBeNull();
  });

  it('fails on a refusal or an unexpected answer, so a purchase is never taken away by mistake', async () => {
    const withAnswer = (body: unknown, status?: number) =>
      revenueCatPurchases({ secretKey: 'sk_test', fetch: answering(body, status) }).premiumPurchaseOf(USER);
    await expect(withAnswer({ message: 'secret detail' }, 500)).rejects.toThrow('RevenueCat refused to return purchases: 500');
    await expect(withAnswer({})).rejects.toThrow('outside the expected shape');
  });

  it('forgets a customer, also one it never saw', async () => {
    const forget = (status: number) => revenueCatPurchases({ secretKey: 'sk_test', fetch: answering({}, status) }).forget(USER);
    await expect(forget(200)).resolves.toBeUndefined();
    await expect(forget(404)).resolves.toBeUndefined();
    await expect(forget(500)).rejects.toThrow('500');
  });
});

describe('revenueCatFromEnv', () => {
  const secret = 'x'.repeat(32);

  it('is off without configuration and on with both variables', () => {
    expect(revenueCatFromEnv({})).toBeUndefined();
    expect(
      revenueCatFromEnv({ REVENUECAT_SECRET_API_KEY: 'sk', REVENUECAT_WEBHOOK_AUTHORIZATION: secret })?.webhookAuthorization,
    ).toBe(secret);
  });

  it('refuses half a configuration and a short webhook secret', () => {
    expect(() => revenueCatFromEnv({ REVENUECAT_SECRET_API_KEY: 'sk' })).toThrow('both');
    expect(() => revenueCatFromEnv({ REVENUECAT_WEBHOOK_AUTHORIZATION: secret })).toThrow('both');
    expect(() =>
      revenueCatFromEnv({ REVENUECAT_SECRET_API_KEY: 'sk', REVENUECAT_WEBHOOK_AUTHORIZATION: 'short' }),
    ).toThrow('32');
  });
});
