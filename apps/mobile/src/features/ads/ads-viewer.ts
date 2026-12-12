import type { AdsViewer, Entitlement } from '@split-pay/shared';
import type { Session } from '@/features/moderation/use-session-area';

/**
 * Who would see an ad (#137), for `shouldShowAds`: someone without an account when there is
 * no session, otherwise the User with `GET /me`'s entitlements, or the ones last cached on
 * this device until it answers (`undefined` when neither has them: no ads). `undefined`
 * while the stored session is still being read.
 */
export function adsViewer(
  { pending, userId }: Session,
  me: { entitlements: readonly Entitlement[] } | undefined,
  cached: readonly Entitlement[] | undefined,
): AdsViewer | undefined {
  if (userId === undefined) return pending ? undefined : { kind: 'without-account' };
  return { kind: 'user', entitlements: me?.entitlements ?? cached };
}
