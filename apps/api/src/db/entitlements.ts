import type { Entitlement, EntitlementSource } from '@split-pay/shared';
import { primaryKey, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { user } from './auth-schema';

/**
 * Entitlements a User holds (#131), e.g. `ad_free` or `premium`. One row per grant: an admin
 * grant and a purchase coexist, and revoking one keeps the other. Which are
 * active is decided by `activeEntitlements` (`@split-pay/shared`). Deleting
 * the account removes them.
 */
export const userEntitlements = pgTable(
  'user_entitlements',
  {
    userId: uuid()
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    entitlement: text().$type<Entitlement>().notNull(),
    source: text().$type<EntitlementSource>().notNull(),
    /** `admin`: the admin's email. `purchase`: e.g. `revenuecat:<product id>`. `trial`: `trial`. */
    grantedBy: text().notNull(),
    grantedAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
    /** Null = permanent. */
    expiresAt: timestamp({ withTimezone: true }),
  },
  (t) => [primaryKey({ columns: [t.userId, t.entitlement, t.source] })],
);
