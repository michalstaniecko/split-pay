/**
 * Language URLs (ADR-0024): English at the root, Polish under `/pl/` with the
 * same English slugs. No Accept-Language redirect; pages link to each other
 * with `hreflang` alternates and a language switcher.
 */

export const locales = ['en', 'pl'] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = 'en';

export type Page = 'home' | 'privacy' | 'terms' | 'contact' | 'howItWorks';

const slugs: Record<Page, string> = {
  home: '',
  privacy: 'privacy',
  terms: 'terms',
  contact: 'contact',
  howItWorks: 'how-it-works',
};

/** The site-relative path of a page in a language, e.g. `/pl/privacy`. */
export function pagePath(locale: Locale, page: Page): string {
  const prefix = locale === defaultLocale ? '/' : `/${locale}/`;
  return prefix + slugs[page];
}

/** `<link rel="alternate" hreflang>` targets for a page: every language, plus English as `x-default`. */
export function alternates(page: Page, site: URL): { hreflang: string; href: string }[] {
  const href = (locale: Locale) => new URL(pagePath(locale, page), site).href;
  return [
    ...locales.map((locale) => ({ hreflang: locale, href: href(locale) })),
    { hreflang: 'x-default', href: href(defaultLocale) },
  ];
}
