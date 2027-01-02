import type { Href } from 'expo-router';

import type { SessionArea } from '@/features/moderation/moderation';

/**
 * The only routes the web export serves (ADR-0024, ADR-0028): group links
 * (`/g/<token>` and the pages under it) and the admin panel with its sign-in
 * (`/sign-in`, `/admin`, `/blocked`). Everything else on the host belongs to
 * the website, so the web root layout sends any other route there with a full
 * page load.
 */
export function isWebRoute(pathname: string): boolean {
  return /^\/g\/[^/]+(\/|$)/.test(pathname) || needsSession(pathname);
}

/** The admin panel's routes, which depend on who is signed in; a group link opens the same for everyone. */
export function needsSession(pathname: string): boolean {
  return /^\/(sign-in|admin|blocked)\/?$/.test(pathname);
}

/** What the root layout shows: a session area, or only the update screen for a build the API no longer supports (ADR-0033). */
export type RootArea = SessionArea | 'update-required';

/**
 * Where a guarded route sends the session instead. Native: sign-in (or the
 * inbox after "Kontynuuj bez konta", ADR-0021), "Konto zablokowane", the
 * update screen, or the inbox. Web: the admin panel is home, never the inbox (ADR-0028).
 */
export function sessionHome(area: RootArea, { local, web }: { local: boolean; web: boolean }): Href {
  if (area === 'update-required') return '/update-required';
  if (area === 'blocked') return '/blocked';
  if (area === 'auth') return local && !web ? '/' : '/sign-in';
  return web ? '/admin' : '/';
}

interface PageLocation {
  readonly pathname: string;
  replace(url: string): void;
}

/**
 * Leaving the SPA for the website: a full load of `/`, so the website's Caddy
 * answers. Behind the website the SPA is only ever loaded at a web route, so
 * any other path comes from navigating in the app. A page loaded at another
 * path means the SPA is served on its own (`expo start --web`): reloading
 * would only load the SPA again, in a loop, so it opens the admin panel
 * instead of staying blank (ADR-0028).
 */
export function createWebsiteExit(location: PageLocation) {
  const loadedAt = location.pathname;
  return () => {
    location.replace(location.pathname !== loadedAt ? '/' : '/admin');
  };
}
