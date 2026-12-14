/**
 * Store screenshot mode (store/README.md): deep-link params that drive the app into
 * store-screenshot states without UI automation.
 *
 * Never import this module statically. Call sites `require` it inside
 * `if (process.env.EXPO_PUBLIC_SCREENSHOT_MODE === '1')`; Babel inlines the variable, so in a
 * build without the flag the branch is dead and Metro leaves this module out of the bundle.
 * The flag must never be set for a store build: `sign-in?email=…&otp=…` signs in from a link.
 */
import type { ScrollViewInstance, ScrollViewProps } from 'react-native';
import { composerStore } from '@/features/entries/composer-store';
import { setThemePreference } from '@/features/theme/theme-store';
import { saveLanguagePreference } from '@/i18n/language-preference';
import { authClient } from '@/lib/auth-client';
import { parseScreenshotParams } from './screenshot-params';

const state: { formScrollY: number; sheetDetent?: number } = { formScrollY: 0 };

/** Called from `+native-intent.tsx` for every incoming link. */
export function applyScreenshotParams(path: string): void {
  const p = parseScreenshotParams(path);
  if (p.theme) setThemePreference(p.theme);
  if (p.lang) saveLanguagePreference(p.lang);
  if (p.scroll !== undefined) state.formScrollY = p.scroll;
  if (p.detent !== undefined) state.sheetDetent = p.detent;
  if (p.draft) composerStore.set(p.draft.groupId, { amount: p.draft.amount, title: p.draft.title });
  if (p.signIn) void signIn(p.signIn.email, p.signIn.otp);
}

async function signIn(email: string, otp: string) {
  const sent = await authClient.emailOtp.sendVerificationOtp({ email, type: 'sign-in' });
  const { error } = sent.error ? sent : await authClient.signIn.emailOtp({ email, otp });
  if (error) console.warn('[screenshot-mode] sign-in failed:', error.message);
}

/** The entry-detail / settle sheet detents, with `?detent=` replacing the first one. */
export function screenshotSheetDetents(detents: number[]): number[] {
  return state.sheetDetent === undefined ? detents : [state.sheetDetent, ...detents.slice(1)];
}

let formScroll: ScrollViewInstance | null = null;

/** Props for the expense form's ScrollView: scrolls to `?scroll=` once the content is laid out. */
export const screenshotFormScrollProps: Pick<ScrollViewProps, 'onContentSizeChange'> & {
  ref: (view: ScrollViewInstance | null) => void;
} = {
  ref: (view) => {
    formScroll = view;
  },
  onContentSizeChange: (_, height) => {
    const y = state.formScrollY;
    if (y > 0 && height > y) setTimeout(() => formScroll?.scrollTo({ y, animated: false }), 300);
  },
};
