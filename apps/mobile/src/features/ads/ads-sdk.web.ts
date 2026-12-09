import type { AdsConsentLike } from './ad-consent-store';
import type { AdsSdkState } from './ads-sdk-store';
import { TEST_IDS } from '../../../ad-config';

export type { AdsSdkState } from './ads-sdk-store';

/** No ads on the web: always `off`, and the AdMob module is never part of the web bundle. */
export const adsSdk = {
  state: (): AdsSdkState => 'off',
  initialize: (): Promise<void> => Promise.resolve(),
  subscribe: (_listener: () => void): (() => void) => () => {},
  consent: (): AdsConsentLike | undefined => undefined,
  banner: (): undefined => undefined,
  bannerUnitId: (): string => TEST_IDS.bannerUnitId.android,
};

export function useAdsSdkState(): AdsSdkState {
  return 'off';
}
