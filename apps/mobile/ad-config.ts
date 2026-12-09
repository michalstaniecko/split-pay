export type AdConfig =
  | { enabled: false }
  | {
      enabled: true;
      mode: 'test' | 'production';
      androidAppId: string;
      iosAppId: string;
      bannerUnitId: { android: string; ios: string };
    };

/** Google's sample AdMob app IDs and adaptive banner test units: they always serve test ads. */
export const TEST_IDS = {
  androidAppId: 'ca-app-pub-3940256099942544~3347511713',
  iosAppId: 'ca-app-pub-3940256099942544~1458002511',
  bannerUnitId: {
    android: 'ca-app-pub-3940256099942544/9214589741',
    ios: 'ca-app-pub-3940256099942544/2435281174',
  },
} as const;

const APP_ID = /^ca-app-pub-\d+~\d+$/;
const UNIT_ID = /^ca-app-pub-\d+\/\d+$/;

/** The production IDs and the shape each must have. */
const PRODUCTION_VARIABLES = {
  ADMOB_ANDROID_APP_ID: APP_ID,
  ADMOB_IOS_APP_ID: APP_ID,
  EXPO_PUBLIC_ADMOB_BANNER_ANDROID: UNIT_ID,
  EXPO_PUBLIC_ADMOB_BANNER_IOS: UNIT_ID,
} as const;
type ProductionVariable = keyof typeof PRODUCTION_VARIABLES;
const PRODUCTION_NAMES = Object.keys(PRODUCTION_VARIABLES) as ProductionVariable[];

/**
 * Whether the build has ads and with which AdMob IDs, from the build environment (#136):
 *
 * - `EXPO_PUBLIC_ADS_ENABLED` turns ads on only when it is exactly `"true"`.
 * - With none of the four production variables set, Google's test IDs are used (`mode: 'test'`).
 *   Production IDs are used only when all four are set and well-formed; a partial or malformed
 *   set throws, so a release never mixes real and test IDs. `__DEV__` plays no part.
 *
 * Pure, and next to `app.config.ts` so the config loader can import it at prebuild time.
 */
export function adConfigFrom(env: Record<string, string | undefined>): AdConfig {
  if (env.EXPO_PUBLIC_ADS_ENABLED !== 'true') return { enabled: false };

  const missing = PRODUCTION_NAMES.filter((name) => !env[name]);
  if (missing.length === PRODUCTION_NAMES.length) {
    return { enabled: true, mode: 'test', ...TEST_IDS, bannerUnitId: { ...TEST_IDS.bannerUnitId } };
  }
  if (missing.length > 0) {
    throw new Error(
      `AdMob production IDs are incomplete: set ${missing.join(', ')} as well, or none of the four to use Google's test IDs.`,
    );
  }
  for (const name of PRODUCTION_NAMES) {
    const pattern = PRODUCTION_VARIABLES[name];
    if (!pattern.test(env[name]!)) {
      const shape =
        pattern === APP_ID ? 'an app ID, ca-app-pub-<digits>~<digits>' : 'an ad unit ID, ca-app-pub-<digits>/<digits>';
      throw new Error(`${name} must be ${shape}; got "${env[name]}".`);
    }
  }

  const { ADMOB_ANDROID_APP_ID, ADMOB_IOS_APP_ID, EXPO_PUBLIC_ADMOB_BANNER_ANDROID, EXPO_PUBLIC_ADMOB_BANNER_IOS } =
    env as Record<ProductionVariable, string>;
  return {
    enabled: true,
    mode: 'production',
    androidAppId: ADMOB_ANDROID_APP_ID,
    iosAppId: ADMOB_IOS_APP_ID,
    bannerUnitId: { android: EXPO_PUBLIC_ADMOB_BANNER_ANDROID, ios: EXPO_PUBLIC_ADMOB_BANNER_IOS },
  };
}

/**
 * The banner unit for one platform, as the JS bundle sees it: Expo inlines only the
 * `EXPO_PUBLIC_ADMOB_BANNER_*` variables (the app IDs are prebuild-only), so this cannot use
 * `adConfigFrom`. `app.config.ts` already validated the same shell's variables at bundle time;
 * anything unset or malformed here falls back to the test unit rather than crashing the app.
 */
export function bannerUnitIdFrom(
  env: { EXPO_PUBLIC_ADMOB_BANNER_ANDROID?: string; EXPO_PUBLIC_ADMOB_BANNER_IOS?: string },
  os: 'android' | 'ios',
): string {
  const value = os === 'android' ? env.EXPO_PUBLIC_ADMOB_BANNER_ANDROID : env.EXPO_PUBLIC_ADMOB_BANNER_IOS;
  return value && UNIT_ID.test(value) ? value : TEST_IDS.bannerUnitId[os];
}

/**
 * The iOS App Tracking Transparency text (`NSUserTrackingUsageDescription`) per app language,
 * the only place it lives. ATT is asked by the UMP IDFA explainer message configured in AdMob
 * (ADR-0027), so only ads builds carry it: `app.config.ts` adds it to Info.plist (English) and
 * to each language's InfoPlist.strings; `app-locales/*.json` never contain it.
 */
export const USER_TRACKING_USAGE_DESCRIPTION: Readonly<Record<string, string>> = {
  en: 'Tabwick uses this to show you more relevant ads. Ads keep the app free.',
  pl: 'Tabwick używa tego, by pokazywać Ci trafniejsze reklamy. Dzięki reklamom aplikacja jest darmowa.',
};

/**
 * SKAdNetwork identifiers for the iOS `SKAdNetworkItems`: Google's own plus its selected
 * third-party buyers, in page order, from https://developers.google.com/admob/ios/3p-skadnetworks
 * (last updated January 30, 2026). Refresh from that page when upgrading the AdMob SDK.
 */
export const SK_AD_NETWORK_ITEMS = [
  'cstr6suwn9.skadnetwork',
  '4fzdc2evr5.skadnetwork',
  '2fnua5tdw4.skadnetwork',
  'ydx93a7ass.skadnetwork',
  'p78axxw29g.skadnetwork',
  'v72qych5uu.skadnetwork',
  'ludvb6z3bs.skadnetwork',
  'cp8zw746q7.skadnetwork',
  '3sh42y64q3.skadnetwork',
  'c6k4g5qg8m.skadnetwork',
  's39g8k73mm.skadnetwork',
  'wg4vff78zm.skadnetwork',
  '3qy4746246.skadnetwork',
  'f38h382jlk.skadnetwork',
  'hs6bdukanm.skadnetwork',
  'mlmmfzh3r3.skadnetwork',
  'v4nxqhlyqp.skadnetwork',
  'wzmmz9fp6w.skadnetwork',
  'su67r6k2v3.skadnetwork',
  'yclnxrl5pm.skadnetwork',
  't38b2kh725.skadnetwork',
  '7ug5zh24hu.skadnetwork',
  'gta9lk7p23.skadnetwork',
  'vutu7akeur.skadnetwork',
  'y5ghdn5j9k.skadnetwork',
  'v9wttpbfk9.skadnetwork',
  'n38lu8286q.skadnetwork',
  '47vhws6wlr.skadnetwork',
  'kbd757ywx3.skadnetwork',
  '9t245vhmpl.skadnetwork',
  'a2p9lx4jpn.skadnetwork',
  '22mmun2rn5.skadnetwork',
  '44jx6755aq.skadnetwork',
  'k674qkevps.skadnetwork',
  '4468km3ulz.skadnetwork',
  '2u9pt9hc89.skadnetwork',
  '8s468mfl3y.skadnetwork',
  'klf5c3l5u5.skadnetwork',
  'ppxm28t8ap.skadnetwork',
  'kbmxgpxpgc.skadnetwork',
  'uw77j35x4d.skadnetwork',
  '578prtvx9j.skadnetwork',
  '4dzt52r2t5.skadnetwork',
  'tl55sbb4fm.skadnetwork',
  'c3frkrj4fj.skadnetwork',
  'e5fvkxwrpn.skadnetwork',
  '8c4e2ghe7u.skadnetwork',
  '3rd42ekr43.skadnetwork',
  '97r2b46745.skadnetwork',
  '3qcr597p9d.skadnetwork',
];
