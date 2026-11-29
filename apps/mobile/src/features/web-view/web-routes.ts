/**
 * The only routes the web export serves (ADR-0024): group links (`/g/<token>`
 * and the pages under it). Everything else on the host belongs to the website,
 * so the web root layout sends any other route there with a full page load.
 */
export function isWebRoute(pathname: string): boolean {
  return /^\/g\/[^/]+(\/|$)/.test(pathname);
}

interface PageLocation {
  readonly pathname: string;
  replace(url: string): void;
}

/**
 * Leaving the SPA for the website: a full load of `/`, so the website's Caddy
 * answers. Behind the website the SPA is only ever loaded at `g/*`, so any
 * other path comes from navigating in the app. A page loaded at a non-`g/*`
 * path means the SPA is served on its own (`expo start --web`): reloading
 * would only load the SPA again, in a loop, so it stays put.
 */
export function createWebsiteExit(location: PageLocation) {
  const loadedAt = location.pathname;
  return () => {
    if (location.pathname !== loadedAt) location.replace('/');
  };
}
