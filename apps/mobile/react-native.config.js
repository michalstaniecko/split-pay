// Autolinking overrides, honoured by Expo's autolinking (expo-modules-autolinking
// `react-native-config`, used by the generated Podfile and settings.gradle).
//
// `react-native-google-mobile-ads` is linked only when the build has ads
// (`EXPO_PUBLIC_ADS_ENABLED=true`, the same switch `app.config.ts` reads via `ad-config.ts`).
// Otherwise its native code is left out: no Google Mobile Ads SDK, no AD_ID permission and no
// SDK privacy manifest, and the Android SDK cannot crash for lack of an APPLICATION_ID.
// The variable must be set in the shell that runs `expo prebuild` and the native build.
const adsEnabled = process.env.EXPO_PUBLIC_ADS_ENABLED === 'true';

module.exports = {
  dependencies: adsEnabled
    ? {}
    : { 'react-native-google-mobile-ads': { platforms: { android: null, ios: null } } },
};
