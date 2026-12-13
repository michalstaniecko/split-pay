import { describe, expect, it } from 'vitest';
import { webAuthOriginsFromEnv, webOriginsFromEnv } from './web-origins';

describe('URL list → origins', () => {
  it('drops a trailing slash and any path', () => {
    expect(webOriginsFromEnv('https://tabwick.app/')).toEqual(['https://tabwick.app']);
    expect(webOriginsFromEnv('https://tabwick.app/g/abc?x=1')).toEqual(['https://tabwick.app']);
    expect(webOriginsFromEnv('http://localhost:8081')).toEqual(['http://localhost:8081']);
  });

  it('takes a comma-separated list', () => {
    expect(webOriginsFromEnv(' https://tabwick.app , http://localhost:8081/ ')).toEqual([
      'https://tabwick.app',
      'http://localhost:8081',
    ]);
  });

  it('is empty when unset or blank', () => {
    expect(webOriginsFromEnv(undefined)).toEqual([]);
    expect(webOriginsFromEnv('')).toEqual([]);
    expect(webOriginsFromEnv(' , ')).toEqual([]);
  });
});

describe('WEB_AUTH_ORIGINS → trusted browser origins (ADR-0028, #169)', () => {
  it('uses WEB_AUTH_ORIGINS independently of WEB_URL', () => {
    expect(
      webAuthOriginsFromEnv({ WEB_AUTH_ORIGINS: 'https://tabwick.app/', WEB_URL: 'https://preview.example.com' }),
    ).toEqual({ origins: ['https://tabwick.app'], warnings: [] });
  });

  it('trusts no web origin when WEB_AUTH_ORIGINS is set but empty, whatever WEB_URL is', () => {
    expect(webAuthOriginsFromEnv({ WEB_AUTH_ORIGINS: '', WEB_URL: 'https://tabwick.app' })).toEqual({
      origins: [],
      warnings: [],
    });
  });

  it('falls back to WEB_URL with a warning when WEB_AUTH_ORIGINS is unset', () => {
    const { origins, warnings } = webAuthOriginsFromEnv({ WEB_URL: 'https://tabwick.app' });
    expect(origins).toEqual(['https://tabwick.app']);
    expect(warnings).toEqual([expect.stringMatching(/WEB_AUTH_ORIGINS not set/)]);
  });

  it('is empty without a warning when neither is set', () => {
    expect(webAuthOriginsFromEnv({})).toEqual({ origins: [], warnings: [] });
  });

  it('warns about an http: auth origin in production', () => {
    const { origins, warnings } = webAuthOriginsFromEnv({
      SENTRY_ENVIRONMENT: 'production',
      WEB_AUTH_ORIGINS: 'https://tabwick.app, http://old.tabwick.app',
    });
    expect(origins).toEqual(['https://tabwick.app', 'http://old.tabwick.app']);
    expect(warnings).toEqual([expect.stringMatching(/WEB_AUTH_ORIGINS has an http: origin in production.*old\.tabwick\.app/)]);
  });

  it('warns about an http: origin taken from the WEB_URL fallback in production', () => {
    const { warnings } = webAuthOriginsFromEnv({ SENTRY_ENVIRONMENT: 'production', WEB_URL: 'http://tabwick.app' });
    expect(warnings).toContainEqual(expect.stringMatching(/WEB_URL has an http: origin in production/));
  });

  it('does not warn about https-only origins in production, or http: outside production', () => {
    expect(
      webAuthOriginsFromEnv({ SENTRY_ENVIRONMENT: 'production', WEB_AUTH_ORIGINS: 'https://tabwick.app' }).warnings,
    ).toEqual([]);
    expect(
      webAuthOriginsFromEnv({ SENTRY_ENVIRONMENT: 'staging', WEB_AUTH_ORIGINS: 'http://localhost:8081' }).warnings,
    ).toEqual([]);
    expect(webAuthOriginsFromEnv({ WEB_AUTH_ORIGINS: 'http://localhost:8081' }).warnings).toEqual([]);
  });

  it('names the variable on an invalid URL', () => {
    expect(() => webAuthOriginsFromEnv({ WEB_AUTH_ORIGINS: 'tabwick.app' })).toThrow(/WEB_AUTH_ORIGINS is not a valid URL/);
    expect(() => webAuthOriginsFromEnv({ WEB_URL: 'tabwick.app' })).toThrow(/WEB_URL is not a valid URL/);
  });
});
