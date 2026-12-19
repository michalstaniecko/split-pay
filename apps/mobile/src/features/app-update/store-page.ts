import type { AppPlatform } from '@split-pay/shared';

/** Where this build's store listing may live; every field is optional at build time. */
export interface StoreLinks {
  appStore?: string | undefined;
  playStore?: string | undefined;
  androidPackage?: string | undefined;
  website?: string | undefined;
}

/**
 * The page that updates the app on `platform`: its store listing, or the
 * website (which links to the stores) when the listing URL is not configured.
 * Android derives the Play listing from the package name. `undefined` when
 * nothing is known (a dev build without `EXPO_PUBLIC_WEB_URL`).
 */
export function storePageUrl(platform: AppPlatform, links: StoreLinks): string | undefined {
  if (platform === 'ios') return links.appStore || links.website;
  if (platform === 'android') {
    const listing = links.androidPackage && `https://play.google.com/store/apps/details?id=${links.androidPackage}`;
    return links.playStore || listing || links.website;
  }
  return links.website;
}
