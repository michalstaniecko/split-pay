import { describe, expect, it } from 'vitest';
import { createWebsiteExit, isWebRoute, needsSession, sessionHome } from './web-routes';

describe('needsSession', () => {
  it('is the admin panel and its sign-in, not group links', () => {
    for (const path of ['/admin', '/admin/', '/sign-in', '/blocked']) expect(needsSession(path)).toBe(true);
    for (const path of ['/g/abc123', '/g/admin', '/']) expect(needsSession(path)).toBe(false);
  });
});

describe('isWebRoute', () => {
  it('allows group links and their pages', () => {
    expect(isWebRoute('/g/abc123')).toBe(true);
    expect(isWebRoute('/g/abc123/')).toBe(true);
    expect(isWebRoute('/g/abc123/stats')).toBe(true);
    expect(isWebRoute('/g/abc123/entries/e1')).toBe(true);
  });

  it('allows the admin panel and its sign-in (ADR-0028)', () => {
    expect(isWebRoute('/sign-in')).toBe(true);
    expect(isWebRoute('/sign-in/')).toBe(true);
    expect(isWebRoute('/admin')).toBe(true);
    expect(isWebRoute('/admin/')).toBe(true);
    expect(isWebRoute('/blocked')).toBe(true);
  });

  it('rejects every other route, the website root included', () => {
    expect(isWebRoute('/')).toBe(false);
    expect(isWebRoute('/groups/g1')).toBe(false);
    expect(isWebRoute('/profile')).toBe(false);
    expect(isWebRoute('/activity')).toBe(false);
    expect(isWebRoute('/report')).toBe(false);
  });

  it('rejects paths that only look like web routes', () => {
    expect(isWebRoute('/g')).toBe(false);
    expect(isWebRoute('/g/')).toBe(false);
    expect(isWebRoute('/gx/abc')).toBe(false);
    expect(isWebRoute('/sign-inx')).toBe(false);
    expect(isWebRoute('/adminx')).toBe(false);
    expect(isWebRoute('/admin/x')).toBe(false);
  });
});

describe('sessionHome', () => {
  const native = { local: false, web: false };
  const web = { local: false, web: true };

  it('native: sign-in, the inbox without an account, "Konto zablokowane", the inbox', () => {
    expect(sessionHome('auth', native)).toBe('/sign-in');
    expect(sessionHome('auth', { ...native, local: true })).toBe('/');
    expect(sessionHome('blocked', native)).toBe('/blocked');
    expect(sessionHome('app', native)).toBe('/');
  });

  it('a build the API no longer supports: only the update screen (ADR-0033)', () => {
    expect(sessionHome('update-required', native)).toBe('/update-required');
    expect(sessionHome('update-required', { ...native, local: true })).toBe('/update-required');
  });

  it('web: the admin panel is home, never the inbox', () => {
    expect(sessionHome('auth', web)).toBe('/sign-in');
    expect(sessionHome('auth', { ...web, local: true })).toBe('/sign-in');
    expect(sessionHome('blocked', web)).toBe('/blocked');
    expect(sessionHome('app', web)).toBe('/admin');
  });
});

describe('createWebsiteExit', () => {
  function fakeLocation(pathname: string) {
    const replaced: string[] = [];
    return { location: { pathname, replace: (url: string) => void replaced.push(url) }, replaced };
  }

  it('reloads to the website after navigating away from the page that was loaded', () => {
    const { location, replaced } = fakeLocation('/g/abc123');
    const leave = createWebsiteExit(location);
    location.pathname = '/groups/g1';
    leave();
    expect(replaced).toEqual(['/']);
  });

  it('opens the admin panel when the SPA was loaded on its own at another path', () => {
    const { location, replaced } = fakeLocation('/');
    const leave = createWebsiteExit(location);
    leave();
    expect(replaced).toEqual(['/admin']);
  });
});
