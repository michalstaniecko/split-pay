import { type PremiumStatus, premiumStatus } from '@split-pay/shared';
import { Hono, type MiddlewareHandler } from 'hono';
import type { Db } from '../db/client';
import { entitlementGrantsOf } from '../entitlements';
import type { AuthEnv } from '../middleware/require-user';
import { startPremiumTrial, syncPremiumPurchase } from '../premium/premium-access';
import type { PurchaseProvider } from '../premium/purchase-provider';

/**
 * My premium access (ADR-0037), mounted at `/me/premium`; `GET /me` carries the status.
 * 503 `premium_unavailable` when this API sells no premium.
 */
export const myPremiumRoutes = ({
  db,
  requireUser,
  provider,
  onPurchaseError,
}: {
  db: Db;
  requireUser: MiddlewareHandler<AuthEnv>;
  provider: PurchaseProvider | undefined;
  onPurchaseError?: ((error: unknown) => void) | undefined;
}) => {
  const statusOf = async (userId: string): Promise<PremiumStatus> =>
    premiumStatus(await entitlementGrantsOf(db, userId), new Date());
  return (
    new Hono<AuthEnv>()
      .use(requireUser)
      /** Starts the free trial. 409 `trial_already_used`. */
      .post('/trial', async (c) => {
        if (!provider) return c.json({ error: 'premium_unavailable' as const }, 503);
        const userId = c.get('user').id;
        const started = await startPremiumTrial(db, userId, new Date());
        if (!started) return c.json({ error: 'trial_already_used' as const }, 409);
        return c.json(await statusOf(userId), 200);
      })
      /**
       * After a purchase or a restore in the app: asks the provider what I bought, so access
       * does not wait for the webhook. 502 `purchase_check_failed`.
       */
      .post('/sync', async (c) => {
        if (!provider) return c.json({ error: 'premium_unavailable' as const }, 503);
        const userId = c.get('user').id;
        try {
          await syncPremiumPurchase(db, provider, userId);
        } catch (error) {
          console.error('[premium] purchase check failed', error);
          onPurchaseError?.(error);
          return c.json({ error: 'purchase_check_failed' as const }, 502);
        }
        return c.json(await statusOf(userId), 200);
      })
  );
};
