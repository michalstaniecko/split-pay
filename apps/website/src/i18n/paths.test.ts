import { describe, expect, it } from 'vitest';
import { alternates, pagePath } from './paths';

describe('pagePath', () => {
  it('puts English at the root', () => {
    expect(pagePath('en', 'home')).toBe('/');
    expect(pagePath('en', 'privacy')).toBe('/privacy');
    expect(pagePath('en', 'terms')).toBe('/terms');
    expect(pagePath('en', 'contact')).toBe('/contact');
    expect(pagePath('en', 'howItWorks')).toBe('/how-it-works');
  });

  it('puts Polish under /pl/ with English slugs', () => {
    expect(pagePath('pl', 'home')).toBe('/pl/');
    expect(pagePath('pl', 'privacy')).toBe('/pl/privacy');
    expect(pagePath('pl', 'terms')).toBe('/pl/terms');
    expect(pagePath('pl', 'contact')).toBe('/pl/contact');
    expect(pagePath('pl', 'howItWorks')).toBe('/pl/how-it-works');
  });
});

describe('alternates', () => {
  it('lists every language and English as x-default, as absolute URLs', () => {
    expect(alternates('privacy', new URL('https://tabwick.app'))).toEqual([
      { hreflang: 'en', href: 'https://tabwick.app/privacy' },
      { hreflang: 'pl', href: 'https://tabwick.app/pl/privacy' },
      { hreflang: 'x-default', href: 'https://tabwick.app/privacy' },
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
