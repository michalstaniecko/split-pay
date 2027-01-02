import { type Entitlement, hasEntitlement } from './entitlements';
import type { FeatureFlags } from './flags';

/**
 * Who would see the ad. People without an account always see ads. A User's
 * `entitlements` are `undefined` until `/me` has answered at least once.
 */
export type AdsViewer =
  | { kind: 'without-account' }
  | { kind: 'user'; entitlements: readonly Entitlement[] | undefined };

const AD_FREE_ENTITLEMENTS: readonly Entitlement[] = ['ad_free', 'premium'];

/**
 * Whether the app may show ads (ADR-0027): only when the build was made with
 * ads, the `ads` flag is on and the viewer neither is an ad-free user nor has premium access (ADR-0037). A User whose
 * entitlements are still unknown gets no ads, so an ad-free user never sees one.
 */
export function shouldShowAds({
  buildEnabled,
  flags,
  viewer,
}: {
  buildEnabled: boolean;
  flags: Pick<FeatureFlags, 'ads'>;
  viewer: AdsViewer;
}): boolean {
  if (!buildEnabled || !flags.ads) return false;
  if (viewer.kind === 'without-account') return true;
  const { entitlements } = viewer;
  return entitlements !== undefined && !AD_FREE_ENTITLEMENTS.some((adFree) => hasEntitlement(entitlements, adFree));
}
