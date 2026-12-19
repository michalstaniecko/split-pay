import { type MinSupported, parseAppVersion } from '@split-pay/shared';
import { parseResponse } from 'hono/client';
import { describe, expect, it } from 'vitest';
import { createTestApp } from '../test/app';
import { minSupportedFromEnv } from './app-config';

const minSupported = minSupportedOf({ ios: '1.2.0', android: '1.1.0' });

function minSupportedOf(versions: { ios: string; android: string }): MinSupported {
  return { ios: parseAppVersion(versions.ios)!, android: parseAppVersion(versions.android)! };
}

const from = (platform: string, version: string) => ({ 'x-app-platform': platform, 'x-app-version': version });

describe('minimum supported app version (ADR-0033)', () => {
  const { app } = createTestApp({ minSupported });
  const get = (path: string, headers: Record<string, string> = {}) => app.request(path, { headers });

  it('answers a version below the minimum with 426 APP_UPDATE_REQUIRED', async () => {
    const res = await get('/health', from('ios', '1.1.9'));
    expect(res.status).toBe(426);
    expect(await res.json()).toEqual({ code: 'APP_UPDATE_REQUIRED' });
  });

  it('gates before authentication, on writes and on Better Auth routes too', async () => {
    expect((await get('/groups', from('android', '1.0.9'))).status).toBe(426);
    const write = await app.request('/groups', {
      method: 'POST',
      headers: { ...from('ios', '1.0.0'), 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'Trip' }),
    });
    expect(write.status).toBe(426);
    expect((await get('/api/auth/get-session', from('ios', '1.0.0'))).status).toBe(426);
  });

  it('lets the minimum version itself through', async () => {
    expect((await get('/health', from('ios', '1.2.0'))).status).toBe(200);
    expect((await get('/health', from('android', '1.1.0'))).status).toBe(200);
  });

  it('lets newer versions through, compared numerically', async () => {
    expect((await get('/health', from('ios', '1.2.1'))).status).toBe(200);
    expect((await get('/health', from('ios', '1.10.0'))).status).toBe(200);
    expect((await get('/health', from('android', '2.0.0'))).status).toBe(200);
  });

  it("uses each platform's own minimum", async () => {
    expect((await get('/health', from('android', '1.1.5'))).status).toBe(200);
    expect((await get('/health', from('ios', '1.1.5'))).status).toBe(426);
  });

  it('treats a request without the headers as the current version', async () => {
    expect((await get('/health')).status).toBe(200);
    expect((await get('/groups')).status).toBe(401);
  });

  it('never gates the web export', async () => {
    expect((await get('/health', from('web', '0.0.1'))).status).toBe(200);
  });

  it.each([
    ['only the version', { 'x-app-version': '0.1.0' }],
    ['only the platform', { 'x-app-platform': 'ios' }],
    ['a version that is not MAJOR.MINOR.PATCH', from('ios', '1.0')],
    ['a pre-release version', from('ios', '1.0.0-beta.1')],
    ['an unknown platform', from('windows', '0.1.0')],
    ['an upper-case platform', from('IOS', '0.1.0')],
  ])('treats malformed headers (%s) as the current version', async (_, headers) => {
    expect((await get('/health', headers)).status).toBe(200);
  });

  it.each(['/app-config', '/flags', '/version'])('keeps %s open to a version below the minimum', async (path) => {
    expect((await get(path, from('ios', '0.9.0'))).status).toBe(200);
  });

  it('serves the minimum and no notices at /app-config', async () => {
    const { client } = createTestApp({ minSupported });
    expect(await parseResponse(client()['app-config'].$get())).toEqual({
      minSupported: { ios: '1.2.0', android: '1.1.0' },
      notices: [],
    });
  });

  it('supports every version when no minimum is configured', async () => {
    const { app: unconfigured, client } = createTestApp();
    expect((await unconfigured.request('/health', { headers: from('ios', '0.0.1') })).status).toBe(200);
    expect(await parseResponse(client()['app-config'].$get())).toEqual({
      minSupported: { ios: '0.0.0', android: '0.0.0' },
      notices: [],
    });
  });
});

describe('minSupportedFromEnv', () => {
  it('reads MIN_APP_VERSION_IOS and MIN_APP_VERSION_ANDROID', () => {
    expect(minSupportedFromEnv({ MIN_APP_VERSION_IOS: '1.2.0', MIN_APP_VERSION_ANDROID: ' 1.1.0 ' })).toEqual({
      ios: '1.2.0',
      android: '1.1.0',
    });
  });

  it('has no minimum for a platform whose variable is unset or empty', () => {
    expect(minSupportedFromEnv({ MIN_APP_VERSION_IOS: '1.2.0', MIN_APP_VERSION_ANDROID: '' })).toEqual({
      ios: '1.2.0',
      android: '0.0.0',
    });
    expect(minSupportedFromEnv({})).toEqual({ ios: '0.0.0', android: '0.0.0' });
  });

  it('throws, naming the variable, on a value that is not a version', () => {
    expect(() => minSupportedFromEnv({ MIN_APP_VERSION_ANDROID: '1.1' })).toThrow(/MIN_APP_VERSION_ANDROID/);
    expect(() => minSupportedFromEnv({ MIN_APP_VERSION_IOS: 'latest' })).toThrow(/MIN_APP_VERSION_IOS/);
  });
});
