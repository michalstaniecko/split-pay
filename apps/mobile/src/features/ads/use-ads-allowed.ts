import { shouldShowAds } from '@split-pay/shared';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useSyncExternalStore } from 'react';
import { useFeatureFlags } from '@/features/flags/feature-flags';
import { meQuery } from '@/features/profile/me-query';
import { authClient } from '@/lib/auth-client';
import { adsSdk } from './ads-sdk';
import { adsViewer } from './ads-viewer';
import { entitlementsCache } from './entitlements-cache';
import { syncEntitlements } from './entitlements-store';

/**
 * Whether this person may see ads now (#137, ADR-0027): the build has ads, the `ads` flag is
 * on and the viewer is not an ad-free user. A User's entitlements come from `GET /me`, or
 * the ones cached on this device until it answers; never loaded means no ads. Keeps the
 * cache in step with the session.
 */
export function useAdsAllowed(): boolean {
  const { data: session, isPending } = authClient.useSession();
  const userId = session?.user.id;
  const me = useQuery({ ...meQuery(), enabled: !!session });
  const flags = useFeatureFlags();

  useEffect(() => {
    syncEntitlements({ pending: isPending, userId }, me.data, entitlementsCache);
  }, [isPending, userId, me.data]);
  const cached = useSyncExternalStore(
    entitlementsCache.subscribe,
    () => entitlementsCache.get(userId),
    () => entitlementsCache.get(userId),
  );

  const viewer = adsViewer({ pending: isPending, userId }, me.data, cached);
  if (!viewer) return false;
  // `off` (no ads in this build or binary) never changes within a launch.
  return shouldShowAds({ buildEnabled: adsSdk.state() !== 'off', flags, viewer });
}
