import { describe, expect, it } from 'vitest';
import { createWebsiteExit, isWebRoute } from './web-routes';

describe('isWebRoute', () => {
  it('allows group links and their pages', () => {
    expect(isWebRoute('/g/abc123')).toBe(true);
    expect(isWebRoute('/g/abc123/')).toBe(true);
    expect(isWebRoute('/g/abc123/stats')).toBe(true);
    expect(isWebRoute('/g/abc123/entries/e1')).toBe(true);
  });

  it('rejects every other route, the website root included', () => {
    expect(isWebRoute('/')).toBe(false);
    expect(isWebRoute('/sign-in')).toBe(false);
    expect(isWebRoute('/groups/g1')).toBe(false);
    expect(isWebRoute('/blocked')).toBe(false);
  });

  it('rejects paths that only look like group links', () => {
    expect(isWebRoute('/g')).toBe(false);
    expect(isWebRoute('/g/')).toBe(false);
    expect(isWebRoute('/gx/abc')).toBe(false);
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
    location.pathname = '/sign-in';
    leave();
    expect(replaced).toEqual(['/']);
  });

  it('stays on a page that was loaded as it is, where a reload would only come back', () => {
    const { location, replaced } = fakeLocation('/');
    const leave = createWebsiteExit(location);
    leave();
    expect(replaced).toEqual([]);
  });
});
