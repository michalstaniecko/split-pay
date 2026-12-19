import { type ClientVersion, clientVersionOf } from '@split-pay/shared';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

/** This build as the API sees it (ADR-0033): its platform and the `version` from `app.json`. */
export const thisBuild: ClientVersion = clientVersionOf(Platform.OS, Constants.expoConfig?.version);

/** The headers that name `client` on every API request; none for the current version. */
export function versionHeaders(client: ClientVersion): Record<string, string> {
  return client.kind === 'app' ? { 'x-app-platform': client.platform, 'x-app-version': client.version } : {};
}
