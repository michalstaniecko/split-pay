import { type Entitlement, hasEntitlement } from './entitlements';
import type { FeatureFlags } from './flags';

/**
 * Who would see the ad. People without an account always see ads. A User's
 * `entitlements` are `undefined` until `/me` has answered at least once.
 */
export type AdsViewer =
  | { kind: 'without-account' }
  | { kind: 'user'; entitlements: readonly Entitlement[] | undefined };

/**
 * Whether the app may show ads (ADR-0027): only when the build was made with
 * ads, the `ads` flag is on and the viewer is not an ad-free user. A User whose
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
  return viewer.entitlements !== undefined && !hasEntitlement(viewer.entitlements, 'ad_free');
}
