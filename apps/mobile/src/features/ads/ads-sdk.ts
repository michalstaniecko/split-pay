import * as Sentry from '@sentry/react-native';
import { useSyncExternalStore } from 'react';
import { Platform, TurboModuleRegistry } from 'react-native';
import { bannerUnitIdFrom } from '../../../ad-config';
import type { AdsConsentLike } from './ad-consent-store';
import { type AdsSdkState, createAdsSdk, type MobileAdsLike } from './ads-sdk-store';

export type { AdsSdkState } from './ads-sdk-store';

type AdsModule = typeof import('react-native-google-mobile-ads');
export type AdsBanner = Pick<AdsModule, 'BannerAd' | 'BannerAdSize'>;

/** Read literally so Expo inlines it; the same variable decides at prebuild whether the native module is linked. */
const ADS_ENABLED = process.env.EXPO_PUBLIC_ADS_ENABLED === 'true';

let nativeModulePresent: boolean | undefined;

/**
 * Ads only when the bundle has them and the binary links the native module: a bundle built
 * with ads on a binary built without (or the reverse) stays `off` instead of crashing.
 */
function available(): boolean {
  if (!ADS_ENABLED) return false;
  nativeModulePresent ??= TurboModuleRegistry.get('RNGoogleMobileAdsModule') != null;
  return nativeModulePresent;
}

/** The only place that loads `react-native-google-mobile-ads`, lazily and only when `available()`. */
function requireModule(): typeof import('react-native-google-mobile-ads') {
  // A lazy require, not an import: ads-off bundles and binaries must never evaluate it.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require('react-native-google-mobile-ads') as typeof import('react-native-google-mobile-ads');
}

function load(): MobileAdsLike {
  return requireModule().default();
}

/** The SDK's error carries no personal data; tagged so it can be found among other reports. */
function report(error: unknown): void {
  Sentry.captureException(error, { tags: { feature: 'ads', step: 'initialize' } });
}

const store = createAdsSdk({ available, load, report });

/**
 * The AdMob SDK (#136): nothing starts at import time. Consent (#137) uses `consent()` and calls
 * `initialize()` once ads may be requested; the banner (#138) uses `bannerUnitId()`. The web gets
 * `ads-sdk.web.ts`, which is always `off`.
 */
export const adsSdk = {
  state: store.state,
  initialize: store.initialize,
  subscribe: store.subscribe,
  /** Google UMP (`AdsConsent`) for consent (#137), or `undefined` when the build or binary has no ads. */
  consent: (): AdsConsentLike | undefined => (available() ? requireModule().AdsConsent : undefined),
  /**
   * The banner component and its sizes (#138), or `undefined` when the build or binary has no
   * ads. Only `ad-banner.tsx` renders it; it mounts one banner, on the inbox.
   */
  banner: (): AdsBanner | undefined => {
    if (!available()) return undefined;
    const { BannerAd, BannerAdSize } = requireModule();
    return { BannerAd, BannerAdSize };
  },
  /** This platform's banner unit: the production one when set at build time, else Google's test unit. */
  bannerUnitId: (): string =>
    bannerUnitIdFrom(
      {
        EXPO_PUBLIC_ADMOB_BANNER_ANDROID: process.env.EXPO_PUBLIC_ADMOB_BANNER_ANDROID,
        EXPO_PUBLIC_ADMOB_BANNER_IOS: process.env.EXPO_PUBLIC_ADMOB_BANNER_IOS,
      },
      Platform.OS === 'android' ? 'android' : 'ios',
    ),
};

/** The SDK's state, re-rendering on change. */
export function useAdsSdkState(): AdsSdkState {
  return useSyncExternalStore(adsSdk.subscribe, adsSdk.state, adsSdk.state);
}
