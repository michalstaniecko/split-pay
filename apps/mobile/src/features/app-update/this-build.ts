import { type ClientVersion, clientVersionOf, isAppPlatform } from '@split-pay/shared';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { webUrl } from '@/lib/web-url';
import { storePageUrl } from './store-page';

/** This build as the API sees it (ADR-0033): its platform and the `version` from `app.json`. */
export const thisBuild: ClientVersion = clientVersionOf(Platform.OS, Constants.expoConfig?.version);

/** The headers that name `client` on every API request; none for the current version. */
export function versionHeaders(client: ClientVersion): Record<string, string> {
  return client.kind === 'app' ? { 'x-app-platform': client.platform, 'x-app-version': client.version } : {};
}

/** Where this build is updated: its store listing, inlined at build time like the web footer's. */
export const thisBuildStorePage = isAppPlatform(Platform.OS)
  ? storePageUrl(Platform.OS, {
      appStore: process.env.EXPO_PUBLIC_APP_STORE_URL,
      playStore: process.env.EXPO_PUBLIC_PLAY_STORE_URL,
      androidPackage: Constants.expoConfig?.android?.package,
      website: webUrl,
    })
  : undefined;
