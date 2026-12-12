import type { AdsConsentLike } from './ad-consent-store';
import type { AdsSdkState } from './ads-sdk-store';

export type { AdsSdkState } from './ads-sdk-store';

/** No ads on the web: always `off`, and the AdMob module is never part of the web bundle. */
export const adsSdk = {
  state: (): AdsSdkState => 'off',
  initialize: (): Promise<void> => Promise.resolve(),
  subscribe: (_listener: () => void): (() => void) => () => {},
  consent: (): AdsConsentLike | undefined => undefined,
  banner: (): undefined => undefined,
  /** Empty: the web never renders a banner (`ad-banner.web.tsx`). */
  bannerUnitId: (): string => '',
};

export function useAdsSdkState(): AdsSdkState {
  return 'off';
}
