import { type Entitlement, type EntitlementGrant, type EntitlementSource, hasEntitlement, isGrantActive } from './entitlements';
import type { FeatureFlags } from './flags';

/** How long the free trial of premium lasts. Each account has one. */
export const PREMIUM_TRIAL_DAYS = 14;

/**
 * Features that need an entitlement (ADR-0037). A new one is added here and to
 * `ENTITLEMENT_FOR`; its API route asks `mayUseFeature` and the premium screen lists it.
 */
export const PREMIUM_FEATURES = ['receipt_reading'] as const;
export type PremiumFeature = (typeof PREMIUM_FEATURES)[number];

/** One purchase unlocks them all; a feature sold on its own would name another entitlement. */
const ENTITLEMENT_FOR: Record<PremiumFeature, Entitlement> = { receipt_reading: 'premium' };

export function mayUseFeature(
  feature: PremiumFeature,
  { flags, entitlements }: { flags: Pick<FeatureFlags, 'premium'>; entitlements: readonly Entitlement[] },
): boolean {
  return !flags.premium || hasEntitlement(entitlements, ENTITLEMENT_FOR[feature]);
}

export function premiumTrialEnd(startedAt: Date): Date {
  const end = new Date(startedAt);
  end.setUTCDate(end.getUTCDate() + PREMIUM_TRIAL_DAYS);
  return end;
}

/** Why a User has premium access, or `none`. Of several active grants, the one that lasts longest. */
export type PremiumAccess = 'purchased' | 'granted' | 'trial' | 'none';

export interface PremiumStatus {
  access: PremiumAccess;
  /** When the access ends; `null` without access or when it never ends. */
  endsAt: string | null;
  /** The account has not used its free trial yet. */
  trialAvailable: boolean;
}

const ACCESS_FROM: Record<EntitlementSource, PremiumAccess> = { purchase: 'purchased', admin: 'granted', trial: 'trial' };
const SOURCES_BY_PRECEDENCE: readonly EntitlementSource[] = ['purchase', 'admin', 'trial'];

const endOf = ({ expiresAt }: EntitlementGrant) => (expiresAt === null ? Infinity : new Date(expiresAt).getTime());

export function premiumStatus(grants: readonly EntitlementGrant[], now: Date): PremiumStatus {
  const premium = grants.filter((grant) => grant.entitlement === 'premium');
  const [longest] = premium
    .filter((grant) => isGrantActive(grant, now))
    .sort(
      (a, b) =>
        Number(endOf(b) > endOf(a)) - Number(endOf(b) < endOf(a)) ||
        SOURCES_BY_PRECEDENCE.indexOf(a.source) - SOURCES_BY_PRECEDENCE.indexOf(b.source),
    );
  return {
    access: longest ? ACCESS_FROM[longest.source] : 'none',
    endsAt: longest?.expiresAt ? new Date(longest.expiresAt).toISOString() : null,
    trialAvailable: !premium.some((grant) => grant.source === 'trial'),
  };
}
