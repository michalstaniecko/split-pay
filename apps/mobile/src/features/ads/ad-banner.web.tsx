import type { AdPlacement } from './ad-banner';

/** No ads on the web: nothing renders, and the AdMob library is never part of the web bundle. */
export function AdBanner(_props: { placement: AdPlacement }): null {
  return null;
}
