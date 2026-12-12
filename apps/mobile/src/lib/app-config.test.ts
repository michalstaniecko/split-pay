import type { ExpoConfig } from 'expo/config';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
// Tests the root-level app.config.ts; lives under src/ because vitest only collects src/**.
import appConfig from '../../app.config';

const projectRoot = fileURLToPath(new URL('../..', import.meta.url));

const base: ExpoConfig = {
  name: 'Tabwick',
  slug: 'tabwick',
  locales: { pl: './app-locales/pl.json', en: './app-locales/en.json' },
  ios: { bundleIdentifier: 'app.tabwick', infoPlist: { CFBundleAllowMixedLocalizations: true } },
  android: { package: 'app.tabwick', predictiveBackGestureEnabled: false },
};

const resolve = (env: Record<string, string | undefined>) => {
  for (const [key, value] of Object.entries(env)) vi.stubEnv(key, value);
  return appConfig({ config: base, projectRoot, staticConfigPath: null, packageJsonPath: null });
};

afterEach(() => {
  vi.unstubAllEnvs();
});

/** The iOS strings of one language as prebuild resolves them: a path is read relative to the project, an object is used as is. */
const iosStrings = (config: ExpoConfig, lang: string): Record<string, string> => {
  const source = config.locales?.[lang];
  const locale = typeof source === 'string' ? JSON.parse(readFileSync(join(projectRoot, source), 'utf8')) : source;
  return locale?.ios ?? {};
};

describe('app config: https group links', () => {
  it('associates the web host with the app for /g/* links', () => {
    const config = resolve({ NODE_ENV: 'production', EXPO_PUBLIC_WEB_URL: 'https://tabwick.app' });

    expect(config.ios?.associatedDomains).toEqual(['applinks:tabwick.app']);
    expect(config.ios?.bundleIdentifier).toBe('app.tabwick');
    expect(config.android?.intentFilters).toEqual([
      {
        action: 'VIEW',
        autoVerify: true,
        data: [{ scheme: 'https', host: 'tabwick.app', pathPrefix: '/g/' }],
        category: ['BROWSABLE', 'DEFAULT'],
      },
    ]);
    expect(config.android?.package).toBe('app.tabwick');
  });

  it('associates nothing in local dev', () => {
    for (const EXPO_PUBLIC_WEB_URL of [undefined, '', 'http://localhost:8081']) {
      const config = resolve({ NODE_ENV: 'development', EXPO_PUBLIC_WEB_URL });

      expect(config.ios).toEqual(base.ios);
      expect(config.android).toEqual(base.android);
    }
  });
});

describe('app config: no tabwick:// share links outside dev', () => {
  it('fails a production build without a web URL', () => {
    expect(() => resolve({ NODE_ENV: 'production', EXPO_PUBLIC_WEB_URL: undefined })).toThrow(/EXPO_PUBLIC_WEB_URL/);
    expect(() => resolve({ NODE_ENV: 'production', EXPO_PUBLIC_WEB_URL: '' })).toThrow(/EXPO_PUBLIC_WEB_URL/);
  });

  it('fails a production build with a web URL that is not a URL', () => {
    expect(() => resolve({ NODE_ENV: 'production', EXPO_PUBLIC_WEB_URL: 'tabwick.app' })).toThrow(
      /EXPO_PUBLIC_WEB_URL/,
    );
  });

  it('fails a production build with a non-https web URL, such as the dev one from .env.example', () => {
    expect(() => resolve({ NODE_ENV: 'production', EXPO_PUBLIC_WEB_URL: 'http://localhost:8081' })).toThrow(
      /EXPO_PUBLIC_WEB_URL/,
    );
  });

  it('lets dev builds fall back to the app scheme', () => {
    expect(() => resolve({ NODE_ENV: 'development', EXPO_PUBLIC_WEB_URL: undefined })).not.toThrow();
  });
});

describe('app config: AdMob behind EXPO_PUBLIC_ADS_ENABLED', () => {
  const adsPlugin = (config: ExpoConfig) =>
    config.plugins?.find((plugin) => Array.isArray(plugin) && plugin[0] === 'react-native-google-mobile-ads');

  it('leaves the AdMob config plugin out by default', () => {
    for (const EXPO_PUBLIC_ADS_ENABLED of [undefined, '', 'false']) {
      const config = resolve({ NODE_ENV: 'development', EXPO_PUBLIC_ADS_ENABLED });

      expect(JSON.stringify(config.plugins)).not.toContain('react-native-google-mobile-ads');
    }
  });

  it("adds the AdMob config plugin with Google's test app IDs when ads are on and no production IDs are set", () => {
    const config = resolve({ NODE_ENV: 'development', EXPO_PUBLIC_ADS_ENABLED: 'true' });

    expect(adsPlugin(config)).toEqual([
      'react-native-google-mobile-ads',
      expect.objectContaining({
        androidAppId: 'ca-app-pub-3940256099942544~3347511713',
        iosAppId: 'ca-app-pub-3940256099942544~1458002511',
        delayAppMeasurementInit: true,
        skAdNetworkItems: expect.arrayContaining(['cstr6suwn9.skadnetwork', '3qcr597p9d.skadnetwork']),
      }),
    ]);
  });

  it('explains tracking for the ATT prompt only when ads are on (UMP IDFA explainer, #137)', () => {
    const config = resolve({ NODE_ENV: 'development', EXPO_PUBLIC_ADS_ENABLED: 'true' });
    expect((adsPlugin(config) as [string, object])[1]).toHaveProperty(
      'userTrackingUsageDescription',
      'Tabwick uses this to show you more relevant ads. Ads keep the app free.',
    );

    const adsOff = resolve({ NODE_ENV: 'development', EXPO_PUBLIC_ADS_ENABLED: undefined });
    expect(JSON.stringify(adsOff)).not.toContain('userTrackingUsageDescription');
  });

  it('localises the ATT text only in ads builds; the other iOS strings stay', () => {
    const adsOn = resolve({ NODE_ENV: 'development', EXPO_PUBLIC_ADS_ENABLED: 'true' });
    expect(iosStrings(adsOn, 'en')).toMatchObject({
      NSCameraUsageDescription: 'Tabwick uses the camera to photograph receipts and your profile picture.',
      NSUserTrackingUsageDescription: 'Tabwick uses this to show you more relevant ads. Ads keep the app free.',
    });
    expect(iosStrings(adsOn, 'pl')).toMatchObject({
      NSCameraUsageDescription: 'Tabwick używa aparatu do robienia zdjęć paragonów i zdjęcia profilowego.',
      NSUserTrackingUsageDescription:
        'Tabwick używa tego, by pokazywać Ci trafniejsze reklamy. Dzięki reklamom aplikacja jest darmowa.',
    });

    const adsOff = resolve({ NODE_ENV: 'development', EXPO_PUBLIC_ADS_ENABLED: undefined });
    for (const lang of ['en', 'pl']) {
      expect(iosStrings(adsOff, lang)).toHaveProperty('NSCameraUsageDescription');
      expect(iosStrings(adsOff, lang)).not.toHaveProperty('NSUserTrackingUsageDescription');
    }
  });

  it('warns, without failing, when a production build would serve test ads (staging)', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    resolve({ NODE_ENV: 'production', EXPO_PUBLIC_WEB_URL: 'https://tabwick.app', EXPO_PUBLIC_ADS_ENABLED: 'true' });

    expect(warn).toHaveBeenCalledWith(expect.stringMatching(/test ads/i));
    warn.mockRestore();
  });

  it('fails the build when the production IDs are incomplete', () => {
    expect(() =>
      resolve({
        NODE_ENV: 'production',
        EXPO_PUBLIC_WEB_URL: 'https://tabwick.app',
        EXPO_PUBLIC_ADS_ENABLED: 'true',
        ADMOB_ANDROID_APP_ID: 'ca-app-pub-1111111111111111~2222222222',
      }),
    ).toThrow(/ADMOB_IOS_APP_ID/);
  });
});
