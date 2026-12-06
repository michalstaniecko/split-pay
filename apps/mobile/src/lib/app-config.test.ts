import type { ExpoConfig } from 'expo/config';
import { afterEach, describe, expect, it, vi } from 'vitest';
// Tests the root-level app.config.ts; lives under src/ because vitest only collects src/**.
import appConfig from '../../app.config';

const base: ExpoConfig = {
  name: 'Tabwick',
  slug: 'tabwick',
  ios: { bundleIdentifier: 'app.tabwick', infoPlist: { CFBundleAllowMixedLocalizations: true } },
  android: { package: 'app.tabwick', predictiveBackGestureEnabled: false },
};

const resolve = (env: Record<string, string | undefined>) => {
  for (const [key, value] of Object.entries(env)) vi.stubEnv(key, value);
  return appConfig({ config: base, projectRoot: '/', staticConfigPath: null, packageJsonPath: null });
};

afterEach(() => {
  vi.unstubAllEnvs();
});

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
