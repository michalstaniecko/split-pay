import { createHash, timingSafeEqual } from 'node:crypto';
import { zValidator } from '@hono/zod-validator';
import { Id } from '@split-pay/shared';
import { Hono } from 'hono';
import { z } from 'zod';
import type { Db } from '../db/client';
import { syncPremiumPurchase } from '../premium/premium-access';
import type { PremiumSales } from '../premium/revenuecat';

/** Whom an event is about. A transfer names both accounts and has no `app_user_id`. */
const WebhookBody = z.object({
  event: z.object({
    app_user_id: z.string().optional(),
    original_app_user_id: z.string().optional(),
    aliases: z.array(z.string()).optional(),
    transferred_from: z.array(z.string()).optional(),
    transferred_to: z.array(z.string()).optional(),
  }),
});
type WebhookEvent = z.infer<typeof WebhookBody>['event'];

/** RevenueCat's own anonymous ids are left out: every User is known to it by their id here. */
function userIdsIn(event: WebhookEvent): string[] {
  const named = [
    event.app_user_id,
    event.original_app_user_id,
    ...(event.aliases ?? []),
    ...(event.transferred_from ?? []),
    ...(event.transferred_to ?? []),
  ];
  return [...new Set(named.filter((id): id is string => Id.safeParse(id).success))];
}

const digest = (value: string) => createHash('sha256').update(value).digest();
const sameSecret = (a: string, b: string) => timingSafeEqual(digest(a), digest(b));

/**
 * RevenueCat's webhook (ADR-0037), at `/webhooks/revenuecat`. An event only says whose
 * purchases changed; what they have now is read from RevenueCat, so events may repeat or come
 * out of order. An error makes RevenueCat send the event again.
 */
export const revenueCatWebhookRoutes = ({
  db,
  sales,
  onError,
}: {
  db: Db;
  sales: PremiumSales | undefined;
  onError?: ((error: unknown) => void) | undefined;
}) =>
  new Hono().post(
    '/',
    async (c, next) => {
      if (!sales) return c.json({ error: 'not_found' as const }, 404);
      if (!sameSecret(c.req.header('authorization') ?? '', sales.webhookAuthorization)) {
        return c.json({ error: 'unauthorized' as const }, 401);
      }
      await next();
    },
    zValidator('json', WebhookBody),
    async (c) => {
      try {
        for (const userId of userIdsIn(c.req.valid('json').event)) {
          await syncPremiumPurchase(db, sales!.provider, userId);
        }
      } catch (error) {
        console.error('[premium] webhook failed', error);
        onError?.(error);
        return c.json({ error: 'purchase_check_failed' as const }, 502);
      }
      return c.json({ received: true as const }, 200);
    },
  );
