import { usePathname } from 'expo-router';
import { type ReactNode, useEffect } from 'react';
import { createWebsiteExit, isWebRoute } from './web-routes';

// Created at load, so it knows which path the page was loaded at.
const leaveForWebsite = createWebsiteExit(window.location);

/**
 * On the web only group links (`g/*`) are the app's (ADR-0024). Any other
 * route, whether typed, navigated to in the app or a guard's redirect (e.g.
 * to sign-in), reloads to `/`, the website. Nothing is rendered meanwhile, so
 * no sign-in form flashes. The native build renders every route (`web-route-guard.tsx`).
 */
export function WebRouteGuard({ children }: { children: ReactNode }) {
  const allowed = isWebRoute(usePathname());
  useEffect(() => {
    if (!allowed) leaveForWebsite();
  }, [allowed]);
  return allowed ? children : null;
}
