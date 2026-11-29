import type { ReactNode } from 'react';

/**
 * On the web only group links are the app's — see `web-route-guard.web.tsx`.
 * Native: every route is the app's, so children pass through.
 */
export function WebRouteGuard({ children }: { children: ReactNode }) {
  return children;
}
