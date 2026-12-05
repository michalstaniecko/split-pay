import { describe, expect, it } from 'vitest';
import { alternates, pagePath } from './paths';

describe('pagePath', () => {
  it('puts English at the root', () => {
    expect(pagePath('en', 'home')).toBe('/');
    expect(pagePath('en', 'privacy')).toBe('/privacy');
    expect(pagePath('en', 'terms')).toBe('/terms');
  });

  it('puts Polish under /pl/ with English slugs', () => {
    expect(pagePath('pl', 'home')).toBe('/pl/');
    expect(pagePath('pl', 'privacy')).toBe('/pl/privacy');
    expect(pagePath('pl', 'terms')).toBe('/pl/terms');
  });
});

describe('alternates', () => {
  it('lists every language and English as x-default, as absolute URLs', () => {
    expect(alternates('privacy', new URL('https://rimbli.app'))).toEqual([
      { hreflang: 'en', href: 'https://rimbli.app/privacy' },
      { hreflang: 'pl', href: 'https://rimbli.app/pl/privacy' },
      { hreflang: 'x-default', href: 'https://rimbli.app/privacy' },
    ]);
  });

  it('keeps the trailing slash of the Polish home page', () => {
    expect(alternates('home', new URL('https://stage.example.com/'))).toEqual([
      { hreflang: 'en', href: 'https://stage.example.com/' },
      { hreflang: 'pl', href: 'https://stage.example.com/pl/' },
      { hreflang: 'x-default', href: 'https://stage.example.com/' },
    ]);
  });
});
