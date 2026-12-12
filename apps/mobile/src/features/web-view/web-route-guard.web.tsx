import { usePathname } from 'expo-router';
import { type ReactNode, useEffect } from 'react';
import { createWebsiteExit, isWebRoute } from './web-routes';

// Created at load, so it knows which path the page was loaded at.
const leaveForWebsite = createWebsiteExit(window.location);

/**
 * On the web only group links (`g/*`, ADR-0024) and the admin panel with its
 * sign-in (`/sign-in`, `/admin`, `/blocked`, ADR-0028) are the app's. Any
 * other route, whether typed, navigated to in the app or a guard's redirect,
 * reloads to `/`, the website (served on its own, `/admin`). Nothing is
 * rendered meanwhile, so no app screen flashes. The native build renders every route (`web-route-guard.tsx`).
 */
export function WebRouteGuard({ children }: { children: ReactNode }) {
  const allowed = isWebRoute(usePathname());
  useEffect(() => {
    if (!allowed) leaveForWebsite();
  }, [allowed]);
  return allowed ? children : null;
}
