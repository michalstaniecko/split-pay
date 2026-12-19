import { describe, expect, it } from 'vitest';
import {
  AppConfig,
  type AppVersion,
  clientVersionOf,
  compareVersions,
  type MinSupported,
  parseAppVersion,
  requiresUpdate,
} from './app-version';

const v = (value: string): AppVersion => {
  const version = parseAppVersion(value);
  if (!version) throw new Error(`not a version: ${value}`);
  return version;
};

describe('parseAppVersion', () => {
  it('accepts MAJOR.MINOR.PATCH and trims whitespace', () => {
    expect(parseAppVersion('1.0.0')).toBe('1.0.0');
    expect(parseAppVersion('0.12.300')).toBe('0.12.300');
    expect(parseAppVersion(' 2.3.4\n')).toBe('2.3.4');
  });

  it.each(['', '1', '1.0', '1.0.0.0', 'v1.0.0', '1.0.0-beta.1', '1.0.0+14', '01.0.0', '1.a.0', '-1.0.0', '1.0.1234567890'])(
    'rejects %j',
    (value) => {
      expect(parseAppVersion(value)).toBeNull();
    },
  );
});

describe('compareVersions', () => {
  it('orders by major, then minor, then patch, numerically', () => {
    expect(compareVersions(v('1.0.0'), v('2.0.0'))).toBeLessThan(0);
    expect(compareVersions(v('1.10.0'), v('1.9.0'))).toBeGreaterThan(0);
    expect(compareVersions(v('1.2.10'), v('1.2.9'))).toBeGreaterThan(0);
    expect(compareVersions(v('2.0.0'), v('1.99.99'))).toBeGreaterThan(0);
  });

  it('is zero for the same version', () => {
    expect(compareVersions(v('1.2.3'), v(' 1.2.3 '))).toBe(0);
  });

  it('sorts a list of versions', () => {
    const sorted = ['1.10.0', '1.2.0', '0.9.9', '1.2.10', '1.2.9'].map(v).sort(compareVersions);
    expect(sorted).toEqual(['0.9.9', '1.2.0', '1.2.9', '1.2.10', '1.10.0']);
  });
});

describe('clientVersionOf', () => {
  it('names an app build from a known platform and a valid version', () => {
    expect(clientVersionOf('android', ' 1.4.0 ')).toEqual({ kind: 'app', platform: 'android', version: '1.4.0' });
    expect(clientVersionOf(' ios ', '1.0.0')).toEqual({ kind: 'app', platform: 'ios', version: '1.0.0' });
  });

  it.each([
    [undefined, undefined],
    ['ios', undefined],
    [undefined, '1.0.0'],
    ['ios', '1.0'],
    ['windows', '1.0.0'],
    ['IOS', '1.0.0'],
  ])('is the current version for platform %j and version %j', (platform, version) => {
    expect(clientVersionOf(platform, version)).toEqual({ kind: 'current' });
  });
});

describe('requiresUpdate', () => {
  const minSupported: MinSupported = { ios: v('1.2.0'), android: v('1.1.0') };

  it('is true below the minimum of the platform', () => {
    expect(requiresUpdate({ kind: 'app', platform: 'ios', version: v('1.1.9') }, minSupported)).toBe(true);
    expect(requiresUpdate({ kind: 'app', platform: 'android', version: v('1.0.9') }, minSupported)).toBe(true);
  });

  it('is false at or above the minimum of the platform', () => {
    expect(requiresUpdate({ kind: 'app', platform: 'ios', version: v('1.2.0') }, minSupported)).toBe(false);
    expect(requiresUpdate({ kind: 'app', platform: 'ios', version: v('1.2.1') }, minSupported)).toBe(false);
    expect(requiresUpdate({ kind: 'app', platform: 'android', version: v('1.1.0') }, minSupported)).toBe(false);
  });

  it("uses each platform's own minimum", () => {
    expect(requiresUpdate({ kind: 'app', platform: 'android', version: v('1.1.5') }, minSupported)).toBe(false);
    expect(requiresUpdate({ kind: 'app', platform: 'ios', version: v('1.1.5') }, minSupported)).toBe(true);
  });

  it('never gates the web or a request without version headers', () => {
    expect(requiresUpdate({ kind: 'app', platform: 'web', version: v('0.0.1') }, minSupported)).toBe(false);
    expect(requiresUpdate({ kind: 'current' }, minSupported)).toBe(false);
  });
});

describe('AppConfig', () => {
  it('parses the /app-config response', () => {
    expect(AppConfig.parse({ minSupported: { ios: '1.0.0', android: '1.0.1' }, notices: [] })).toEqual({
      minSupported: { ios: '1.0.0', android: '1.0.1' },
      notices: [],
    });
  });

  it('rejects a minimum that is not a version', () => {
    expect(AppConfig.safeParse({ minSupported: { ios: 'latest', android: '1.0.0' }, notices: [] }).success).toBe(false);
  });
});
