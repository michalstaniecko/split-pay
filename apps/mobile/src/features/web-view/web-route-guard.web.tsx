import { usePathname } from 'expo-router';
import { type ReactNode, useEffect, useState } from 'react';
import { authClient } from '@/lib/auth-client';
import { createWebsiteExit, isWebRoute, needsSession } from './web-routes';

// Created at load, so it knows which path the page was loaded at.
const leaveForWebsite = createWebsiteExit(window.location);

/**
 * True once the first read of the session cookie has answered, and from then
 * on: Better Auth reports `isPending` again whenever it re-reads a signed-out
 * session, and hiding the sign-in form then would lose what was typed.
 */
function useSessionWasRead(): boolean {
  const { isPending } = authClient.useSession();
  const [wasRead, setWasRead] = useState(!isPending);
  if (!isPending && !wasRead) setWasRead(true);
  return wasRead;
}

/**
 * On the web only group links (`g/*`, ADR-0024) and the admin panel with its
 * sign-in (`/sign-in`, `/admin`, `/blocked`, ADR-0028) are the app's. Any
 * other route, whether typed, navigated to in the app or a guard's redirect,
 * reloads to `/`, the website (served on its own, `/admin`). Nothing is
 * rendered meanwhile, so no app screen flashes. The admin panel's routes also
 * wait for the session: unread, it counts as signed out, and the redirect to
 * sign-in and back would drop the open section from the URL.
 * The native build renders every route (`web-route-guard.tsx`).
 */
export function WebRouteGuard({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const allowed = isWebRoute(pathname);
  const sessionWasRead = useSessionWasRead();
  useEffect(() => {
    if (!allowed) leaveForWebsite();
  }, [allowed]);
  return allowed && (sessionWasRead || !needsSession(pathname)) ? children : null;
}
