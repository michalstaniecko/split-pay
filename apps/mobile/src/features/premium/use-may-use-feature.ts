import { mayUseFeature, type PremiumFeature } from '@split-pay/shared';
import { useQuery } from '@tanstack/react-query';
import { useFeatureFlags } from '@/features/flags/feature-flags';
import { meQuery } from '@/features/profile/me-query';

/**
 * Whether to offer a premium feature or the premium screen in its place (ADR-0037).
 * True until `/me` has answered: the API has the last word and answers `premium_required`.
 */
export function useMayUseFeature(feature: PremiumFeature): boolean {
  const flags = useFeatureFlags();
  const entitlements = useQuery(meQuery()).data?.entitlements;
  return entitlements === undefined || mayUseFeature(feature, { flags, entitlements });
}
