/**
 * Reading and changing a User's entitlements (#131): `/me` and the admin
 * panel (#134) use these; the table is `db/entitlements.ts`.
 */
import { activeEntitlements, type Entitlement, type EntitlementGrant, EntitlementSource, hasEntitlement, isGrantActive } from '@split-pay/shared';
import { and, asc, eq, inArray, sql } from 'drizzle-orm';
import type { Db } from './db/client';
import { user, userEntitlements } from './db/schema';

/** The User's entitlements active at `now` (`/me`). Read per request, never cached in the session. */
export async function entitlementsOf(db: Pick<Db, 'select'>, userId: string, now: Date): Promise<Entitlement[]> {
  return activeEntitlements(await entitlementGrantsOf(db, userId), now);
}

/** Every grant the User holds, expired ones too. */
export async function entitlementGrantsOf(db: Pick<Db, 'select'>, userId: string): Promise<EntitlementGrant[]> {
  return db
    .select({ entitlement: userEntitlements.entitlement, source: userEntitlements.source, expiresAt: userEntitlements.expiresAt })
    .from(userEntitlements)
    .where(eq(userEntitlements.userId, userId));
}

/**
 * The admin panel's view of one entitlement, `ad_free` (#134) or `premium` (ADR-0037):
 * lists rows of every source, grants and revokes only the `admin` one.
 * `db` may be an open transaction, so the admin action log (#166) is written with the change.
 */
export const adminEntitlements = (db: Pick<Db, 'select' | 'insert' | 'delete'>, entitlement: Entitlement) => ({
  /** Users holding a row of these sources, oldest grant first; expired rows are `active: false`. */
  async list(now: Date, sources: readonly EntitlementSource[] = EntitlementSource.options) {
    const rows = await db
      .select({
        id: user.id,
        email: user.email,
        name: user.name,
        source: userEntitlements.source,
        grantedBy: userEntitlements.grantedBy,
        grantedAt: userEntitlements.grantedAt,
        expiresAt: userEntitlements.expiresAt,
      })
      .from(userEntitlements)
      .innerJoin(user, eq(user.id, userEntitlements.userId))
      .where(and(eq(userEntitlements.entitlement, entitlement), inArray(userEntitlements.source, sources)))
      .orderBy(asc(userEntitlements.grantedAt));
    return rows.map((r) => ({
      ...r,
      grantedAt: r.grantedAt.toISOString(),
      expiresAt: r.expiresAt?.toISOString() ?? null,
      active: isGrantActive(r, now),
    }));
  },
  /**
   * Grants it to the User with this email (case-insensitive), replacing an
   * earlier admin grant. Undefined when no User has the email.
   */
  async grant({ email, expiresAt, grantedBy }: { email: string; expiresAt: Date | null; grantedBy: string }) {
    const [target] = await db
      .select({ id: user.id })
      .from(user)
      .where(sql`lower(${user.email}) = ${email.toLowerCase()}`);
    if (!target) return undefined;
    const grantedAt = new Date();
    await db
      .insert(userEntitlements)
      .values({ userId: target.id, entitlement, source: 'admin', grantedBy, grantedAt, expiresAt })
      .onConflictDoUpdate({
        target: [userEntitlements.userId, userEntitlements.entitlement, userEntitlements.source],
        set: { grantedBy, grantedAt, expiresAt },
      });
    return { userId: target.id };
  },
  /**
   * Removes the admin grant only. `stillActive`: whether it is still active from another source;
   * `revoked`: the grant removed, if there was one.
   */
  async revoke(userId: string, now: Date) {
    const [revoked] = await db
      .delete(userEntitlements)
      .where(
        and(
          eq(userEntitlements.userId, userId),
          eq(userEntitlements.entitlement, entitlement),
          eq(userEntitlements.source, 'admin'),
        ),
      )
      .returning({ grantedBy: userEntitlements.grantedBy, grantedAt: userEntitlements.grantedAt, expiresAt: userEntitlements.expiresAt });
    return { stillActive: hasEntitlement(await entitlementsOf(db, userId, now), entitlement), revoked };
  },
});
