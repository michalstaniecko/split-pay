import { zValidator } from '@hono/zod-validator';
import { EntitlementGrantRequest, Id, isGrantActive } from '@split-pay/shared';
import { Hono, type MiddlewareHandler } from 'hono';
import type { Db } from '../db/client';
import { adminEntitlements } from '../entitlements';
import type { AuthEnv } from '../middleware/require-user';
import { recordAdminAction } from './moderation';

/** Premium access in the admin panel (ADR-0037), mounted at `/admin/premium`: purchases, and grants by email. */
export const adminPremiumRoutes = ({
  db,
  requireUser,
  requireAdmin,
}: {
  db: Db;
  requireUser: MiddlewareHandler<AuthEnv>;
  requireAdmin: MiddlewareHandler<AuthEnv>;
}) =>
  new Hono<AuthEnv>()
    .use(requireUser)
    .use(requireAdmin)
    /** Purchases and admin grants, without trials. */
    .get('/', async (c) =>
      c.json({ premium: await adminEntitlements(db, 'premium').list(new Date(), ['purchase', 'admin']) }, 200),
    )
    .post('/', zValidator('json', EntitlementGrantRequest), async (c) => {
      const { email, expiresAt: iso } = c.req.valid('json');
      const expiresAt = iso === null ? null : new Date(iso);
      if (!isGrantActive({ expiresAt }, new Date())) return c.json({ error: 'expires_in_past' as const }, 400);
      const adminEmail = c.get('user').email;
      const granted = await db.transaction(async (tx) => {
        const done = await adminEntitlements(tx, 'premium').grant({ email, expiresAt, grantedBy: adminEmail });
        if (done) {
          await recordAdminAction(tx, {
            adminEmail,
            action: 'entitlement.grant',
            targetId: done.userId,
            details: { entitlement: 'premium', email, expiresAt: iso },
          });
        }
        return done;
      });
      if (!granted) return c.json({ error: 'not_found' as const }, 404);
      return c.json(granted, 200);
    })
    /** Takes back the admin grant only: a purchase or a running trial stays. */
    .delete('/:userId', async (c) => {
      const userId = c.req.param('userId');
      if (!Id.safeParse(userId).success) return c.json({ error: 'not_found' as const }, 404);
      const adminEmail = c.get('user').email;
      const revoked = await db.transaction(async (tx) => {
        const grant = (await adminEntitlements(tx, 'premium').revoke(userId, new Date())).revoked;
        await recordAdminAction(tx, {
          adminEmail,
          action: 'entitlement.revoke',
          targetId: userId,
          details: {
            entitlement: 'premium',
            grant: grant
              ? {
                  grantedBy: grant.grantedBy,
                  grantedAt: grant.grantedAt.toISOString(),
                  expiresAt: grant.expiresAt?.toISOString() ?? null,
                }
              : null,
          },
        });
        return grant !== undefined;
      });
      return c.json({ revoked }, 200);
    });
