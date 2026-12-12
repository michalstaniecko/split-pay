import { describe, expect, it } from 'vitest';
import { adConfigFrom, bannerUnitIdFrom } from './ad-config';

describe('adConfigFrom: the build switch', () => {
  it('is off unless EXPO_PUBLIC_ADS_ENABLED is exactly "true"', () => {
    for (const EXPO_PUBLIC_ADS_ENABLED of [undefined, '', 'false', '1', 'TRUE', 'True', ' true', 'yes']) {
      expect(adConfigFrom({ EXPO_PUBLIC_ADS_ENABLED })).toEqual({ enabled: false });
    }
  });
});

describe('adConfigFrom: test mode', () => {
  it("uses Google's sample app IDs and test adaptive banner units when no production ID is set", () => {
    expect(adConfigFrom({ EXPO_PUBLIC_ADS_ENABLED: 'true' })).toEqual({
      enabled: true,
      mode: 'test',
      androidAppId: 'ca-app-pub-3940256099942544~3347511713',
      iosAppId: 'ca-app-pub-3940256099942544~1458002511',
      bannerUnitId: {
        android: 'ca-app-pub-3940256099942544/9214589741',
        ios: 'ca-app-pub-3940256099942544/2435281174',
      },
    });
  });

  it('treats empty production variables as unset, as an .env file with blank values leaves them', () => {
    const config = adConfigFrom({
      EXPO_PUBLIC_ADS_ENABLED: 'true',
      ADMOB_ANDROID_APP_ID: '',
      ADMOB_IOS_APP_ID: '',
      EXPO_PUBLIC_ADMOB_BANNER_ANDROID: '',
      EXPO_PUBLIC_ADMOB_BANNER_IOS: '',
    });
    expect(config).toMatchObject({ enabled: true, mode: 'test' });
  });
});

// Well-formed, made-up IDs: real ones are never committed.
const PRODUCTION_ENV = {
  EXPO_PUBLIC_ADS_ENABLED: 'true',
  ADMOB_ANDROID_APP_ID: 'ca-app-pub-1111111111111111~2222222222',
  ADMOB_IOS_APP_ID: 'ca-app-pub-1111111111111111~3333333333',
  EXPO_PUBLIC_ADMOB_BANNER_ANDROID: 'ca-app-pub-1111111111111111/4444444444',
  EXPO_PUBLIC_ADMOB_BANNER_IOS: 'ca-app-pub-1111111111111111/5555555555',
};

describe('adConfigFrom: production mode', () => {
  it('uses the production IDs when all four are set', () => {
    expect(adConfigFrom(PRODUCTION_ENV)).toEqual({
      enabled: true,
      mode: 'production',
      androidAppId: 'ca-app-pub-1111111111111111~2222222222',
      iosAppId: 'ca-app-pub-1111111111111111~3333333333',
      bannerUnitId: {
        android: 'ca-app-pub-1111111111111111/4444444444',
        ios: 'ca-app-pub-1111111111111111/5555555555',
      },
    });
  });

  it('ignores production IDs while ads are off', () => {
    expect(adConfigFrom({ ...PRODUCTION_ENV, EXPO_PUBLIC_ADS_ENABLED: undefined })).toEqual({ enabled: false });
  });
});

describe('adConfigFrom: incomplete production IDs', () => {
  it('fails naming every missing variable when only some are set', () => {
    const env = { ...PRODUCTION_ENV, ADMOB_IOS_APP_ID: undefined, EXPO_PUBLIC_ADMOB_BANNER_IOS: '' };
    expect(() => adConfigFrom(env)).toThrow(/ADMOB_IOS_APP_ID, EXPO_PUBLIC_ADMOB_BANNER_IOS/);
  });

  it('fails when a single production ID is set', () => {
    expect(() =>
      adConfigFrom({ EXPO_PUBLIC_ADS_ENABLED: 'true', ADMOB_ANDROID_APP_ID: PRODUCTION_ENV.ADMOB_ANDROID_APP_ID }),
    ).toThrow(/ADMOB_IOS_APP_ID, EXPO_PUBLIC_ADMOB_BANNER_ANDROID, EXPO_PUBLIC_ADMOB_BANNER_IOS/);
  });
});

describe('adConfigFrom: malformed production IDs', () => {
  it('fails when an app ID is not ca-app-pub-<digits>~<digits>, e.g. a unit ID pasted in its place', () => {
    for (const ADMOB_ANDROID_APP_ID of ['ca-app-pub-1111111111111111/2222222222', 'pub-1111111111111111~2', 'x']) {
      expect(() => adConfigFrom({ ...PRODUCTION_ENV, ADMOB_ANDROID_APP_ID })).toThrow(/ADMOB_ANDROID_APP_ID/);
    }
    expect(() => adConfigFrom({ ...PRODUCTION_ENV, ADMOB_IOS_APP_ID: 'ca-app-pub-1~2 ' })).toThrow(/ADMOB_IOS_APP_ID/);
  });

  it('fails when a banner unit ID is not ca-app-pub-<digits>/<digits>, e.g. an app ID pasted in its place', () => {
    expect(() =>
      adConfigFrom({ ...PRODUCTION_ENV, EXPO_PUBLIC_ADMOB_BANNER_ANDROID: 'ca-app-pub-1111111111111111~4444444444' }),
    ).toThrow(/EXPO_PUBLIC_ADMOB_BANNER_ANDROID/);
    expect(() => adConfigFrom({ ...PRODUCTION_ENV, EXPO_PUBLIC_ADMOB_BANNER_IOS: 'banner' })).toThrow(
      /EXPO_PUBLIC_ADMOB_BANNER_IOS/,
    );
  });
});

describe('bannerUnitIdFrom: the banner unit in the JS bundle, which has no app IDs', () => {
  it("uses the platform's production unit when it is set", () => {
    expect(bannerUnitIdFrom(PRODUCTION_ENV, 'android')).toBe('ca-app-pub-1111111111111111/4444444444');
    expect(bannerUnitIdFrom(PRODUCTION_ENV, 'ios')).toBe('ca-app-pub-1111111111111111/5555555555');
  });

  it("falls back to Google's test adaptive banner unit when it is unset or malformed", () => {
    expect(bannerUnitIdFrom({}, 'android')).toBe('ca-app-pub-3940256099942544/9214589741');
    expect(bannerUnitIdFrom({ EXPO_PUBLIC_ADMOB_BANNER_IOS: '' }, 'ios')).toBe('ca-app-pub-3940256099942544/2435281174');
    expect(bannerUnitIdFrom({ EXPO_PUBLIC_ADMOB_BANNER_IOS: 'ca-app-pub-1~2' }, 'ios')).toBe(
      'ca-app-pub-3940256099942544/2435281174',
    );
  });
});
