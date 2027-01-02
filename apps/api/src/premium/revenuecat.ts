import { z } from 'zod';
import type { PurchaseProvider } from './purchase-provider';

/** The entitlement's identifier in the RevenueCat project. */
const ENTITLEMENT_ID = 'premium';
const BASE_URL = 'https://api.revenuecat.com/v1';
const TIMEOUT_MS = 10_000;
const MIN_WEBHOOK_SECRET_LENGTH = 32;

const Customer = z.object({
  subscriber: z.object({
    entitlements: z.record(
      z.string(),
      z.object({
        product_identifier: z.string(),
        purchase_date: z.coerce.date(),
        expires_date: z.iso
          .datetime()
          .nullable()
          .transform((iso) => (iso === null ? null : new Date(iso))),
      }),
    ),
  }),
});

export interface RevenueCatConfig {
  /** Secret API key (v1) of the RevenueCat project. */
  secretKey: string;
  fetch?: (url: string, init: RequestInit) => Promise<Response>;
}

/** Purchases tracked by RevenueCat. Errors carry only the status: never the key, the user or the response body. */
export function revenueCatPurchases({ secretKey, fetch: doFetch = fetch }: RevenueCatConfig): PurchaseProvider {
  const request = (method: 'GET' | 'DELETE', userId: string) =>
    doFetch(`${BASE_URL}/subscribers/${encodeURIComponent(userId)}`, {
      method,
      headers: { authorization: `Bearer ${secretKey}`, accept: 'application/json' },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  return {
    async premiumPurchaseOf(userId) {
      const res = await request('GET', userId);
      if (!res.ok) {
        await res.body?.cancel();
        throw new Error(`RevenueCat refused to return purchases: ${res.status}`);
      }
      const customer = Customer.safeParse(await res.json());
      if (!customer.success) throw new Error('RevenueCat answered outside the expected shape');
      const premium = customer.data.subscriber.entitlements[ENTITLEMENT_ID];
      if (!premium) return null;
      return {
        reference: `revenuecat:${premium.product_identifier}`,
        purchasedAt: premium.purchase_date,
        expiresAt: premium.expires_date,
      };
    },
    async forget(userId) {
      const res = await request('DELETE', userId);
      await res.body?.cancel();
      const neverSeen = res.status === 404;
      if (!res.ok && !neverSeen) throw new Error(`RevenueCat refused to delete a customer: ${res.status}`);
    },
  };
}

/** Purchases, and the `Authorization` header RevenueCat sends with its webhooks. */
export interface PremiumSales {
  provider: PurchaseProvider;
  webhookAuthorization: string;
}

/**
 * Premium sales from `REVENUECAT_*`, or `undefined` without them: then there is no premium and
 * every feature is free. Throws when only one is set, as purchases would then go unnoticed.
 */
export function revenueCatFromEnv(env: Record<string, string | undefined>): PremiumSales | undefined {
  const secretKey = env.REVENUECAT_SECRET_API_KEY?.trim();
  const webhookAuthorization = env.REVENUECAT_WEBHOOK_AUTHORIZATION?.trim();
  if (!secretKey && !webhookAuthorization) return undefined;
  if (!secretKey || !webhookAuthorization) {
    throw new Error('Set both REVENUECAT_SECRET_API_KEY and REVENUECAT_WEBHOOK_AUTHORIZATION, or neither');
  }
  if (webhookAuthorization.length < MIN_WEBHOOK_SECRET_LENGTH) {
    throw new Error(`REVENUECAT_WEBHOOK_AUTHORIZATION must have at least ${MIN_WEBHOOK_SECRET_LENGTH} characters`);
  }
  return { provider: revenueCatPurchases({ secretKey }), webhookAuthorization };
}
