import { QueryClientProvider, useQuery } from '@tanstack/react-query';
import { SplashScreen, Stack } from 'expo-router';
import { useEffect } from 'react';
import { Platform } from 'react-native';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { AdConsentGate } from '@/features/ads/ad-consent';
import { appConfigQuery } from '@/features/app-update/app-config-query';
import { useUpdateRequired } from '@/features/app-update/update-required';
import { useWithoutAccount } from '@/features/auth/without-account';
import { blockedStatus } from '@/features/moderation/blocked-status-store';
import { useSessionArea } from '@/features/moderation/use-session-area';
import { localDatabases } from '@/features/offline/local-session';
import { meQuery } from '@/features/profile/me-query';
import { WebRouteGuard } from '@/features/web-view/web-route-guard';
import { type RootArea, sessionHome } from '@/features/web-view/web-routes';
import { LocaleProvider } from '@/i18n/locale-provider';
import { authClient } from '@/lib/auth-client';
import { ReportingErrorBoundary, setErrorReportingUser } from '@/lib/error-reporting';
import { queryClient } from '@/lib/query-client';

void SplashScreen.preventAutoHideAsync();
// Local groups live in the device database, signed in or not (ADR-0021); web has none.
if (Platform.OS !== 'web') localDatabases.openDevice();

// Catches render and effect errors anywhere in the app, reports them and shows a retry
// screen instead of crashing; without it they never reach Sentry (see error-reporting.ts).
export const ErrorBoundary = ReportingErrorBoundary;

export default function RootLayout() {
  return (
    // KeyboardProvider: keyboard tracking for the composer's KeyboardAvoidingView and, on Android,
    // FormScrollView (#205). On web it renders a plain view.
    <KeyboardProvider>
      <LocaleProvider>
        <QueryClientProvider client={queryClient}>
          <WebRouteGuard>
            <RootNavigator />
          </WebRouteGuard>
        </QueryClientProvider>
      </LocaleProvider>
    </KeyboardProvider>
  );
}

/**
 * Signed-in users see the app, everyone else the sign-in flow — or, after
 * "Kontynuuj bez konta" (native only), the app with local groups only, with
 * sign-in still reachable (ADR-0021). A blocked
 * account (#48) sees only "Konto zablokowane" — no inbox, no group links —
 * and a build the API no longer supports only "Zaktualizuj aplikację" (ADR-0033).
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
  const sessionArea = useSessionArea({ pending: isPending, userId }, me.data, blockedStatus);
  // A build below the API's minimum sees only the update screen (ADR-0033). The web export
  // ships with the API, so it never checks.
  useQuery({ ...appConfigQuery(), enabled: Platform.OS !== 'web' });
  const area: RootArea = useUpdateRequired() ? 'update-required' : sessionArea;
  // Signed out by choice: local groups only, nothing that needs the API.
  const chosenWithoutAccount = useWithoutAccount();
  const local = area === 'auth' && chosenWithoutAccount;
  // Where a guarded route sends the user instead (e.g. the app's start URL "/" while signed out).
  // On the web, home is the admin panel (ADR-0028).
  const home = sessionHome(area, { local, web: Platform.OS === 'web' });
  return (
    <>
      {/* Ad consent (#137) runs after this first render, in the app proper only, and never holds the splash. */}
      <AdConsentGate enabled={area === 'app' || local} />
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
        <Stack.Protected guard={area === 'update-required'} redirectTo={home}>
          <Stack.Screen name="update-required" />
        </Stack.Protected>
        <Stack.Protected guard={area === 'app' || area === 'auth'} redirectTo={home}>
          <Stack.Screen name="g/[token]" />
        </Stack.Protected>
      </Stack>
    </>
  );
}
