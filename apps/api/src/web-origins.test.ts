import { describe, expect, it } from 'vitest';
import { webOriginsFromEnv } from './web-origins';

describe('WEB_URL → trusted browser origins (ADR-0028)', () => {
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

  it('is empty when unset or blank (no web sign-in)', () => {
    expect(webOriginsFromEnv(undefined)).toEqual([]);
    expect(webOriginsFromEnv('')).toEqual([]);
    expect(webOriginsFromEnv(' , ')).toEqual([]);
  });
});
