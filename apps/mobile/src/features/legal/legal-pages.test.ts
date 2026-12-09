import { describe, expect, it } from 'vitest';
import { legalPageUrl } from './legal-pages';

describe('legalPageUrl', () => {
  it('links English pages at the website root', () => {
    expect(legalPageUrl('privacy', 'en')).toBe('https://tabwick.app/privacy');
    expect(legalPageUrl('terms', 'en')).toBe('https://tabwick.app/terms');
  });

  it('links Polish pages under /pl/', () => {
    expect(legalPageUrl('privacy', 'pl')).toBe('https://tabwick.app/pl/privacy');
    expect(legalPageUrl('terms', 'pl')).toBe('https://tabwick.app/pl/terms');
  });

  it('falls back to English for other locales', () => {
    expect(legalPageUrl('terms', 'de')).toBe('https://tabwick.app/terms');
  });
});
