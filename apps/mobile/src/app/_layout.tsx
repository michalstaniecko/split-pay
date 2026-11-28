import { QueryClientProvider, useQuery } from '@tanstack/react-query';
import { SplashScreen, Stack, usePathname } from 'expo-router';
import { type ReactNode, useEffect } from 'react';
import { Platform } from 'react-native';
import { useWithoutAccount } from '@/features/auth/without-account';
import { blockedStatus } from '@/features/moderation/blocked-status-store';
import { useSessionArea } from '@/features/moderation/use-session-area';
import { localDatabases } from '@/features/offline/local-session';
import { meQuery } from '@/features/profile/me-query';
import { createWebsiteExit, isWebRoute } from '@/features/web-view/web-routes';
import { LocaleProvider } from '@/i18n/locale-provider';
import { authClient } from '@/lib/auth-client';
import { setErrorReportingUser } from '@/lib/error-reporting';
import { queryClient } from '@/lib/query-client';

void SplashScreen.preventAutoHideAsync();
// Local groups live in the device database, signed in or not (ADR-0021); web has none.
if (Platform.OS !== 'web') localDatabases.openDevice();
// Created at load, so it knows which path the page was loaded at.
const leaveForWebsite = Platform.OS === 'web' ? createWebsiteExit(window.location) : () => {};

export default function RootLayout() {
  return (
    <LocaleProvider>
      <QueryClientProvider client={queryClient}>
        {Platform.OS === 'web' ? (
          <WebRouteGuard>
            <RootNavigator />
          </WebRouteGuard>
        ) : (
          <RootNavigator />
        )}
      </QueryClientProvider>
    </LocaleProvider>
  );
}

/**
 * On the web only group links (`g/*`) are the app's (ADR-0024). Any other
 * route, whether typed, navigated to in the app or a guard's redirect (e.g.
 * to sign-in), reloads to `/`, the website. Nothing is rendered meanwhile, so
 * no sign-in form flashes.
 */
function WebRouteGuard({ children }: { children: ReactNode }) {
  const allowed = isWebRoute(usePathname());
  useEffect(() => {
    if (!allowed) leaveForWebsite();
  }, [allowed]);
  return allowed ? children : null;
}

/**
 * Signed-in users see the app, everyone else the sign-in flow — or, after
 * "Kontynuuj bez konta" (native only), the app with local groups only, with
 * sign-in still reachable (ADR-0021). A blocked
 * account (#48) sees only "Konto zablokowane" — no inbox, no group links.
 * Signing in or out, or the API reporting the block, flips the guards; Expo
 * Router then swaps the stacks (no manual redirect).
 */
function RootNavigator() {
  const { data: session, isPending } = authClient.useSession();
  const signedIn = !!session;
  const userId = session?.user.id;
  // Error reports carry only the user id (#64).
  useEffect(() => setErrorReportingUser(userId), [userId]);
  const me = useQuery({ ...meQuery(), enabled: signedIn });
  // The splash screen covers reading the stored session and, when online,
  // the API's answer whether the account is blocked.
  const checkingBlock = signedIn && me.isPending && me.fetchStatus === 'fetching';
  useEffect(() => {
    if (!isPending && !checkingBlock) SplashScreen.hide();
  }, [isPending, checkingBlock]);

  // Offline or on an error, the status this device last saw keeps a blocked
  // user out of the inbox (the offline cache would otherwise show it).
  const area = useSessionArea({ pending: isPending, userId }, me.data, blockedStatus);
  // Signed out by choice: local groups only, nothing that needs the API.
  const chosenWithoutAccount = useWithoutAccount();
  const local = area === 'auth' && chosenWithoutAccount;
  // Where a guarded route sends the user instead (e.g. the app's start URL "/" while signed out).
  const home = area === 'auth' && !local ? '/sign-in' : area === 'blocked' ? '/blocked' : '/';
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={area === 'app' || local} redirectTo={home}>
        <Stack.Screen name="(app)" />
      </Stack.Protected>
      <Stack.Protected guard={area === 'auth'} redirectTo={home}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
      <Stack.Protected guard={area === 'blocked'} redirectTo={home}>
        <Stack.Screen name="blocked" />
      </Stack.Protected>
      <Stack.Protected guard={area !== 'blocked'} redirectTo={home}>
        <Stack.Screen name="g/[token]" />
      </Stack.Protected>
    </Stack>
  );
}
