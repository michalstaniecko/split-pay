import type { ThemePreference } from '@/features/theme/theme-preference';
import type { AppLocale } from '@/i18n/locale';

/**
 * What a deep link asks of store screenshot mode (store/README.md). Pure, so it can be
 * tested; `screenshot-link.ts` applies it.
 */
export interface ScreenshotParams {
  /** `?theme=fresh-dark` etc.: saved as the theme preference. */
  theme?: ThemePreference;
  /** `?lang=en|pl`: saved as the app language (applies from the next launch). */
  lang?: AppLocale;
  /** `?scroll=<dp>`: the next expense form scrolls to this offset. */
  scroll?: number;
  /** `?detent=<0..1>`: first detent of the next entry-detail / settle sheet. */
  detent?: number;
  /** `?amount=…&title=…` on a `/groups/<id>/…` link: that group's composer draft. */
  draft?: { groupId: string; amount: string; title: string };
  /** `sign-in?email=…&otp=…`: sign in without typing (`otp` alone is never enough). */
  signIn?: { email: string; otp: string };
}

const GROUP_ID = /groups\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i;

export function parseScreenshotParams(path: string): ScreenshotParams {
  const i = path.indexOf('?');
  const q = new URLSearchParams(i === -1 ? '' : path.slice(i + 1));
  const route = i === -1 ? path : path.slice(0, i);
  const out: ScreenshotParams = {};

  const [family, scheme] = (q.get('theme') ?? '').split('-');
  if ((family === 'fresh' || family === 'classic') && (scheme === 'light' || scheme === 'dark' || scheme === 'system')) {
    out.theme = { family, scheme };
  }
  const lang = q.get('lang');
  if (lang === 'en' || lang === 'pl') out.lang = lang;
  const scroll = Number(q.get('scroll'));
  if (Number.isFinite(scroll) && scroll > 0) out.scroll = scroll;
  const detent = Number(q.get('detent'));
  if (detent > 0 && detent <= 1) out.detent = detent;

  const groupId = GROUP_ID.exec(route)?.[1];
  const amount = q.get('amount');
  const title = q.get('title');
  if (groupId && (amount !== null || title !== null)) out.draft = { groupId, amount: amount ?? '', title: title ?? '' };

  const email = q.get('email');
  const otp = q.get('otp');
  if (/(^|\/)sign-in$/.test(route) && email && otp) out.signIn = { email, otp };
  return out;
}
