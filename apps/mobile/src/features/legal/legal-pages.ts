import { type AppLocale, fallbackLocale, isAppLocale } from '@/i18n/locale';

/**
 * The website that hosts the privacy policy and terms of service (ADR-0024).
 * Fixed to production rather than `EXPO_PUBLIC_WEB_URL`, which is unset or
 * points to the dev server in development: the legal text has one canonical home.
 */
export const websiteUrl = 'https://tabwick.app';

export type LegalPage = 'privacy' | 'terms';

/** Path prefix of each language on the website: English at the root, Polish under `/pl/`. */
const localePrefix: Record<AppLocale, string> = { en: '', pl: '/pl' };

/** URL of a legal page in the app's language; any other locale gets the English page. */
export function legalPageUrl(page: LegalPage, locale: string): string {
  const prefix = localePrefix[isAppLocale(locale) ? locale : fallbackLocale];
  return `${websiteUrl}${prefix}/${page}`;
}
