// TEMPORARY (chore/store-screenshots only): deep-link query params that drive the
// app into store-screenshot states without UI automation. See store/screenshots/HOW-TO.md.
import { composerStore } from '@/features/entries/composer-store';
import { setThemePreference } from '@/features/theme/theme-store';
import { saveLanguagePreference } from '@/i18n/language-preference';

function queryOf(path: string): URLSearchParams {
  const i = path.indexOf('?');
  return new URLSearchParams(i === -1 ? '' : path.slice(i + 1));
}

/** Where the next expense form scrolls to (`?scroll=<dp>`), consumed by the form. */
export const screenshotState: { formScrollY: number; sheetDetent?: number } = { formScrollY: 0 };

/** `?theme=fresh-dark`, `?lang=en`, and on `/groups/<id>/...` `?amount=..&title=..` (composer draft). */
export function applyScreenshotParams(path: string): void {
  const q = queryOf(path);
  const theme = q.get('theme');
  if (theme) {
    const [family, scheme] = theme.split('-');
    if ((family === 'fresh' || family === 'classic') && (scheme === 'light' || scheme === 'dark' || scheme === 'system')) {
      setThemePreference({ family, scheme });
    }
  }
  const scroll = Number(q.get('scroll'));
  if (scroll > 0) screenshotState.formScrollY = scroll;
  // `?detent=0.7` — first detent of the next entry / settle sheet (default 0.6).
  const detent = Number(q.get('detent'));
  if (detent > 0 && detent <= 1) screenshotState.sheetDetent = detent;
  const lang = q.get('lang');
  if (lang === 'en' || lang === 'pl') saveLanguagePreference(lang);
  const groupId = /groups\/([0-9a-f-]{36})/.exec(path)?.[1];
  const amount = q.get('amount');
  const title = q.get('title');
  if (groupId && (amount !== null || title !== null)) {
    composerStore.set(groupId, { amount: amount ?? '', title: title ?? '' });
  }
}
