import { z } from 'zod';

/**
 * Entitlements: things a User holds beyond a plain account, e.g. `ad_free`
 * or `premium` (ADR-0037). A User can hold the same entitlement from several
 * sources (an admin grant and a purchase); each is a separate grant, and revoking one keeps the other.
 */
export const Entitlement = z.enum(['ad_free', 'premium']);
export type Entitlement = z.infer<typeof Entitlement>;

/** Where a grant came from. */
export const EntitlementSource = z.enum(['admin', 'purchase', 'trial']);
export type EntitlementSource = z.infer<typeof EntitlementSource>;

/** One grant of an entitlement. `expiresAt: null` never expires. */
export interface EntitlementGrant {
  entitlement: Entitlement;
  source: EntitlementSource;
  expiresAt: Date | string | null;
}

/**
 * Is the grant active at `now`? A grant whose `expiresAt` is at or before
 * `now` has expired; `null` never expires. The one place this rule lives.
 */
export function isGrantActive(grant: Pick<EntitlementGrant, 'expiresAt'>, now: Date): boolean {
  return grant.expiresAt === null || new Date(grant.expiresAt).getTime() > now.getTime();
}

/** The entitlements active at `now` (see `isGrantActive`): unique and sorted. */
export function activeEntitlements(grants: readonly EntitlementGrant[], now: Date): Entitlement[] {
  const active = new Set<Entitlement>();
  for (const grant of grants) {
    if (isGrantActive(grant, now)) active.add(grant.entitlement);
  }
  return [...active].sort();
}

export function hasEntitlement(entitlements: readonly Entitlement[], entitlement: Entitlement): boolean {
  return entitlements.includes(entitlement);
}

/**
 * Admin grant of an entitlement to a User, by email. `expiresAt: null` is permanent.
 * The email is trimmed; the route matches it case-insensitively.
 * A past `expiresAt` is rejected by the route, not here (schemas have no clock).
 */
export const EntitlementGrantRequest = z.object({
  email: z.string().trim().pipe(z.email()),
  expiresAt: z.iso.datetime().nullable().default(null),
});
export type EntitlementGrantRequest = z.infer<typeof EntitlementGrantRequest>;
