import type { ConfigContext, ExpoConfig } from 'expo/config';
import { withAndroidManifest, withAppBuildGradle, withDangerousMod } from 'expo/config-plugins';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
// The `.ts` extension is required: the config loader compiles this file, but Node's own
// type stripping loads its imports, and Node resolves no extensionless TypeScript paths.
import { adConfigFrom, SK_AD_NETWORK_ITEMS, USER_TRACKING_USAGE_DESCRIPTION } from './ad-config.ts';

/** Gradle properties (e.g. in `~/.gradle/gradle.properties`) naming the Play upload key. */
export const UPLOAD_KEY_PROPERTIES = {
  storeFile: 'TABWICK_UPLOAD_STORE_FILE',
  storePassword: 'TABWICK_UPLOAD_STORE_PASSWORD',
  keyAlias: 'TABWICK_UPLOAD_KEY_ALIAS',
  keyPassword: 'TABWICK_UPLOAD_KEY_PASSWORD',
} as const;

/**
 * Makes the generated `android/app/build.gradle` sign release builds with the Play
 * upload key when `TABWICK_UPLOAD_STORE_FILE` is set as a Gradle property, and with the
 * debug key otherwise (Play rejects those, but local release runs still work). The key
 * and its passwords stay outside the repo. Throws if the template has changed shape, so
 * a release build never silently falls back to the debug key; returns the file unchanged
 * if it was already patched (prebuild without `--clean`).
 */
export function withUploadKeySigning(buildGradle: string): string {
  const p = UPLOAD_KEY_PROPERTIES;
  if (buildGradle.includes(p.storeFile)) return buildGradle;

  const signingConfigs = /^( *)signingConfigs \{\n/m;
  const signingMatch = signingConfigs.exec(buildGradle);
  const buildTypesAt = buildGradle.indexOf('buildTypes {');
  const releaseAt = buildTypesAt < 0 ? -1 : buildGradle.indexOf('release {', buildTypesAt);
  const debugSigning = 'signingConfig signingConfigs.debug';
  const releaseSigningAt = releaseAt < 0 ? -1 : buildGradle.indexOf(debugSigning, releaseAt);
  if (!signingMatch || releaseSigningAt < 0) {
    throw new Error('android/app/build.gradle: no signingConfigs or release buildType to add the upload key to.');
  }

  const indent = signingMatch[1];
  const i1 = indent + '    ';
  const i2 = i1 + '    ';
  const i3 = i2 + '    ';
  const releaseSigningConfig = [
    `${i1}release {`,
    `${i2}if (findProperty('${p.storeFile}')) {`,
    `${i3}storeFile file(findProperty('${p.storeFile}'))`,
    `${i3}storePassword findProperty('${p.storePassword}')`,
    `${i3}keyAlias findProperty('${p.keyAlias}')`,
    `${i3}keyPassword findProperty('${p.keyPassword}')`,
    `${i2}}`,
    `${i1}}`,
    '',
  ].join('\n');

  const withReleaseSigning =
    buildGradle.slice(0, releaseSigningAt) +
    `signingConfig findProperty('${p.storeFile}') ? signingConfigs.release : signingConfigs.debug` +
    buildGradle.slice(releaseSigningAt + debugSigning.length);
  const insertAt = signingMatch.index + signingMatch[0].length;
  return withReleaseSigning.slice(0, insertAt) + releaseSigningConfig + withReleaseSigning.slice(insertAt);
}

/**
 * R8 keep rules the release build needs on top of the libraries' own, appended to the
 * generated `android/app/proguard-rules.pro`.
 *
 * WorkManager 2.7 (pulled in by the Google Mobile Ads SDK) depends on Room 2.2, whose
 * consumer rule `-keep class * extends androidx.room.RoomDatabase` keeps the generated
 * `WorkDatabase_Impl` but, in R8 full mode (the default since AGP 8), not its no-arg
 * constructor. Room creates the database reflectively, so `WorkManagerInitializer` (run by
 * androidx.startup before any JS) crashed every launch with "Failed to create an instance
 * of androidx.work.impl.WorkDatabase".
 */
export const RELEASE_KEEP_RULES = `# Added by app.config.ts (withReleaseKeepRules).
# Room instantiates generated databases (e.g. WorkManager's WorkDatabase_Impl) by reflection.
-keep class * extends androidx.room.RoomDatabase { <init>(); }
`;

/** Appends `RELEASE_KEEP_RULES` to proguard-rules.pro; returns it unchanged if already there. */
export function withReleaseKeepRules(proguardRules: string): string {
  if (proguardRules.includes(RELEASE_KEEP_RULES)) return proguardRules;
  const separator = proguardRules === '' || proguardRules.endsWith('\n') ? '' : '\n';
  return `${proguardRules}${separator}\n${RELEASE_KEEP_RULES}`;
}

/**
 * `EXPO_PUBLIC_WEB_URL`, the base of shared group links and personal claim links
 * (`<web>/g/<token>`). This is the one place that enforces it: production exports
 * (`expo export` for web and EAS Update, release bundles via `export:embed`; Expo CLI
 * runs them with NODE_ENV=production) fail unless it is an https URL, so they never
 * share `tabwick://g/<token>` (opens only where the app is installed) or a dev URL such
 * as `http://localhost:8081`. Dev may leave it empty (links use `tabwick://`) or point it
 * at the Metro web view.
 */
function webUrlFrom(env: NodeJS.ProcessEnv): URL | undefined {
  const value = env.EXPO_PUBLIC_WEB_URL;
  const production = env.NODE_ENV === 'production';
  if (!value) {
    if (production) {
      throw new Error(
        'EXPO_PUBLIC_WEB_URL is required outside dev (e.g. https://tabwick.app): shared group links would otherwise use tabwick://.',
      );
    }
    return undefined;
  }
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`EXPO_PUBLIC_WEB_URL is not a URL: "${value}" (e.g. https://tabwick.app).`);
  }
  if (production && url.protocol !== 'https:') {
    throw new Error(`EXPO_PUBLIC_WEB_URL must be https outside dev, got "${value}" (e.g. https://tabwick.app).`);
  }
  return url;
}

/**
 * The `react-native-google-mobile-ads` config plugin when the build has ads
 * (`EXPO_PUBLIC_ADS_ENABLED=true`, see `ad-config.ts`), otherwise nothing: an ads-off build
 * has no AdMob app ID, and `react-native.config.js` keeps the native module out of it.
 * A production build with Google's test IDs is allowed (staging), with a warning.
 */
function adMobPlugins(env: NodeJS.ProcessEnv): NonNullable<ExpoConfig['plugins']> {
  const ads = adConfigFrom(env);
  if (!ads.enabled) return [];
  if (ads.mode === 'test' && env.NODE_ENV === 'production') {
    console.warn(
      'EXPO_PUBLIC_ADS_ENABLED=true without AdMob production IDs: this build serves Google test ads. Set ADMOB_ANDROID_APP_ID, ADMOB_IOS_APP_ID, EXPO_PUBLIC_ADMOB_BANNER_ANDROID and EXPO_PUBLIC_ADMOB_BANNER_IOS for real ads.',
    );
  }
  return [
    [
      'react-native-google-mobile-ads',
      {
        androidAppId: ads.androidAppId,
        iosAppId: ads.iosAppId,
        // The SDK starts only when consent allows it (adsSdk.initialize, #137).
        delayAppMeasurementInit: true,
        skAdNetworkItems: SK_AD_NETWORK_ITEMS,
        // iOS ATT comes from the UMP IDFA explainer message configured in AdMob (ADR-0027).
        userTrackingUsageDescription: USER_TRACKING_USAGE_DESCRIPTION.en,
      },
    ],
  ];
}

/**
 * The app's `locales` (app.json), with the ATT text (`USER_TRACKING_USAGE_DESCRIPTION`) added to
 * each language's iOS strings when the build has ads. Expo takes a locale as a JSON file path
 * (relative to the project) or as the object itself, so a file is read and returned as an
 * object. Ads-off builds get `locales` unchanged and carry no ATT string. Throws for a
 * language with no ATT text, so a new app language cannot ship it in English by accident.
 */
function localesFor(
  locales: ExpoConfig['locales'],
  env: NodeJS.ProcessEnv,
  projectRoot: string,
): ExpoConfig['locales'] {
  if (!locales || !adConfigFrom(env).enabled) return locales;
  return Object.fromEntries(
    Object.entries(locales).map(([lang, source]) => {
      const text = USER_TRACKING_USAGE_DESCRIPTION[lang];
      if (!text) throw new Error(`ad-config.ts: no USER_TRACKING_USAGE_DESCRIPTION for the app language "${lang}".`);
      const locale = typeof source === 'string' ? JSON.parse(readFileSync(join(projectRoot, source), 'utf8')) : source;
      return [lang, { ...locale, ios: { ...locale.ios, NSUserTrackingUsageDescription: text } }];
    }),
  );
}

/**
 * `app.json` plus the build environment:
 *
 * - An https `EXPO_PUBLIC_WEB_URL` (see `webUrlFrom`) has its host associated with the
 *   app for `/g/*`: iOS `associatedDomains` and an auto-verified Android intent filter.
 *   The host serves the matching `apple-app-site-association` / `assetlinks.json`
 *   (`apps/mobile/docker`). Dev on `http://localhost:8081` gets no association.
 * - The Sentry config plugin (#64): SENTRY_ORG / SENTRY_PROJECT / SENTRY_URL name the
 *   Sentry project, and source maps and debug symbols are uploaded only when
 *   SENTRY_AUTH_TOKEN is set. The token is read by sentry-cli from the environment and
 *   never written into the config. Whether Sentry reports anything at runtime depends
 *   only on EXPO_PUBLIC_SENTRY_DSN.
 * - Android release builds are signed with the Play upload key (`withUploadKeySigning`)
 *   and get the R8 keep rules in `RELEASE_KEEP_RULES` (`withReleaseKeepRules`).
 * - AdMob only with `EXPO_PUBLIC_ADS_ENABLED=true` (`adMobPlugins`), and with it the
 *   localised ATT text (`localesFor`).
 */
export default ({ config, projectRoot }: ConfigContext): ExpoConfig => {
  const { SENTRY_ORG, SENTRY_PROJECT, SENTRY_URL, SENTRY_AUTH_TOKEN } = process.env;
  const webUrl = webUrlFrom(process.env);
  const associatedHost = webUrl?.protocol === 'https:' ? webUrl.host : undefined;
  const expoConfig: ExpoConfig = {
    ...config,
    name: config.name ?? 'Tabwick',
    slug: config.slug ?? 'tabwick',
    locales: localesFor(config.locales, process.env, projectRoot),
    ios: {
      ...config.ios,
      ...(associatedHost ? { associatedDomains: [`applinks:${associatedHost}`] } : {}),
    },
    android: {
      ...config.android,
      ...(associatedHost
        ? {
            intentFilters: [
              {
                action: 'VIEW',
                autoVerify: true,
                data: [{ scheme: 'https', host: associatedHost, pathPrefix: '/g/' }],
                category: ['BROWSABLE', 'DEFAULT'],
              },
            ],
          }
        : {}),
    },
    plugins: [
      ...(config.plugins ?? []),
      [
        '@sentry/react-native/expo',
        {
          ...(SENTRY_ORG ? { organization: SENTRY_ORG } : {}),
          ...(SENTRY_PROJECT ? { project: SENTRY_PROJECT } : {}),
          ...(SENTRY_URL ? { url: SENTRY_URL } : {}),
          disableAutoUpload: !SENTRY_AUTH_TOKEN,
        },
      ],
      ...adMobPlugins(process.env),
    ],
  };
  const signed = withAppBuildGradle(expoConfig, (mod) => {
    if (mod.modResults.language !== 'groovy') {
      throw new Error('android/app/build.gradle is not Groovy: cannot add the upload key.');
    }
    mod.modResults.contents = withUploadKeySigning(mod.modResults.contents);
    return mod;
  });
  const kept = withDangerousMod(signed, [
    'android',
    (mod) => {
      const file = join(mod.modRequest.platformProjectRoot, 'app', 'proguard-rules.pro');
      writeFileSync(file, withReleaseKeepRules(readFileSync(file, 'utf8')));
      return mod;
    },
  ]);
  // Store screenshot mode (store/README.md): the Release build talks to a local http API.
  if (process.env.EXPO_PUBLIC_SCREENSHOT_MODE !== '1') return kept;
  return withAndroidManifest(kept, (mod) => {
    for (const app of mod.modResults.manifest.application ?? []) app.$['android:usesCleartextTraffic'] = 'true';
    return mod;
  });
};
