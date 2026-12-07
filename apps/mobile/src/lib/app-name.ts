import Constants from 'expo-constants';

/**
 * The app's display name (ADR-0022), read from the Expo config (`app.json`). Use it in code
 * outside i18n; Lingui strings and the native permission strings in `app.json` still spell
 * the name literally. A brand name: never translated, and Polish copy leaves it undeclined.
 */
export const appName: string = Constants.expoConfig?.name ?? 'Tabwick';
