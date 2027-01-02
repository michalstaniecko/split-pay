import { useLingui } from '@lingui/react/macro';
import { Stack } from 'expo-router';
import { useUnistyles } from 'react-native-unistyles';
import { InboxHeaderButtons } from '@/components/inbox-header-buttons';
import { usePendingJoin } from '@/features/group-link/use-pending-join';
import { usePushNotifications } from '@/features/notifications/push';
import { useOfflineSync } from '@/features/offline/use-offline-sync';
import { appName } from '@/lib/app-name';
import { authClient } from '@/lib/auth-client';

/** Deep links (group link → Conversation) keep the inbox underneath, so "back" leads home. */
export const unstable_settings = { anchor: 'index' };

/**
 * Entry-detail and settle sheet detents. Store screenshot mode (store/README.md) can change the
 * first one with `?detent=`; that branch is stripped from builds without the flag.
 */
const entrySheetDetents = (): number[] =>
  process.env.EXPO_PUBLIC_SCREENSHOT_MODE === '1'
    ? require('@/features/screenshots/screenshot-link').screenshotSheetDetents([0.6, 1])
    : [0.6, 1];

/**
 * The app: one native stack, no tabs (ADR-0017). The inbox is home;
 * Activity and Profile are pushed from its header; creating things happens in
 * sheets/modals declared here. Signed out ("Kontynuuj bez konta", ADR-0021)
 * only local groups are reachable, and nothing here calls the API.
 */
export default function AppLayout() {
  const { t } = useLingui();
  const { theme } = useUnistyles();
  const signedIn = !!authClient.useSession().data;
  useOfflineSync();
  return (
    <>
      {signedIn ? <AccountEffects /> : null}
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: theme.colors.background },
          headerTintColor: theme.colors.text,
          headerShadowVisible: false,
          contentStyle: { backgroundColor: theme.colors.background },
        }}>
        <Stack.Screen name="index" options={{ title: appName, headerRight: () => <InboxHeaderButtons /> }} />
        <Stack.Screen
          name="new"
          options={{
            title: t`Nowy`,
            presentation: 'formSheet',
            sheetAllowedDetents: 'fitToContents',
            sheetGrabberVisible: true,
            headerShown: false,
          }}
        />
        <Stack.Screen name="new-group" options={{ title: t`Nowa grupa`, presentation: 'modal' }} />
        <Stack.Screen
          name="quick-bill"
          options={{
            title: t`Szybki rachunek`,
            presentation: 'formSheet',
            sheetAllowedDetents: [0.75, 1],
            sheetGrabberVisible: true,
            headerShown: false,
          }}
        />
        {/* Chevron only (no "Tabwick" beside it); the back title stays as the accessible name. */}
        <Stack.Screen
          name="groups/[groupId]/index"
          options={{ title: '', headerBackButtonDisplayMode: 'minimal', headerBackTitle: t`Wstecz` }}
        />
        <Stack.Screen
          name="groups/[groupId]/expense-form"
          options={{
            title: t`Nowy wydatek`,
            presentation: 'formSheet',
            sheetAllowedDetents: [1],
            sheetGrabberVisible: true,
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="groups/[groupId]/entries/[entryId]"
          options={() => ({
            title: t`Wpis`,
            presentation: 'formSheet',
            sheetAllowedDetents: entrySheetDetents(),
            sheetGrabberVisible: true,
            headerShown: false,
          })}
        />
        <Stack.Screen
          name="groups/[groupId]/balances"
          options={{
            title: t`Salda`,
            presentation: 'formSheet',
            sheetAllowedDetents: [0.75, 1],
            sheetGrabberVisible: true,
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="groups/[groupId]/settle"
          options={() => ({
            title: t`Oddaj`,
            presentation: 'formSheet',
            sheetAllowedDetents: entrySheetDetents(),
            sheetGrabberVisible: true,
            headerShown: false,
          })}
        />
        <Stack.Screen name="groups/[groupId]/info" options={{ title: t`Informacje o grupie` }} />
        {/* Signed out there is no Profile: the inbox header's gear opens this instead. */}
        <Stack.Screen name="settings/index" options={{ title: t`Ustawienia` }} />
        {/* What needs no account, opened from Settings and Profile alike. */}
        <Stack.Screen name="settings/language" options={{ title: t`Język` }} />
        <Stack.Screen name="settings/theme" options={{ title: t`Motyw` }} />
        <Stack.Screen name="settings/how-it-works" options={{ title: t`Jak to działa` }} />
        <Stack.Screen name="settings/about" options={{ title: t`O aplikacji` }} />
        {/*
          What needs an account (the API, the user's cache or its outbox): signed
          out (ADR-0021), not even a deep link reaches it.
        */}
        <Stack.Protected guard={signedIn} redirectTo="/">
          <Stack.Screen
            name="groups/[groupId]/entry-conflict"
            options={{
              title: t`Konflikt zmian`,
              presentation: 'formSheet',
              sheetAllowedDetents: 'fitToContents',
              sheetGrabberVisible: true,
              headerShown: false,
            }}
          />
          <Stack.Screen
            name="groups/[groupId]/unsent-entry"
            options={{
              title: t`Nie wysłano`,
              presentation: 'formSheet',
              sheetAllowedDetents: 'fitToContents',
              sheetGrabberVisible: true,
              headerShown: false,
            }}
          />
          {/* Share the group link from the Conversation header (#148). */}
          <Stack.Screen
            name="groups/[groupId]/share"
            options={{
              title: t`Zaproś do grupy`,
              presentation: 'formSheet',
              sheetAllowedDetents: [0.75, 1],
              sheetGrabberVisible: true,
              headerShown: false,
            }}
          />
          {/* Receipt photo viewer (#26), black full screen with its own close button. */}
          <Stack.Screen
            name="groups/[groupId]/receipt"
            options={{ presentation: 'fullScreenModal', headerShown: false, animation: 'fade' }}
          />
          {/* Amounts on the receipt photo (ADR-0036): covers the expense form it was opened from. */}
          <Stack.Screen
            name="groups/[groupId]/receipt-split"
            options={{ presentation: 'fullScreenModal', headerShown: false }}
          />
          {/* People across groups (ADR-0035). */}
          <Stack.Screen name="people/index" options={{ title: t`Osoby` }} />
          <Stack.Screen
            name="people/[userId]/index"
            options={{ title: '', headerBackButtonDisplayMode: 'minimal', headerBackTitle: t`Wstecz` }}
          />
          <Stack.Screen
            name="people/pin"
            options={{
              title: t`Przypnij osobę`,
              presentation: 'formSheet',
              sheetAllowedDetents: [0.75, 1],
              sheetGrabberVisible: true,
              headerShown: false,
            }}
          />
          <Stack.Screen
            name="people/[userId]/settle"
            options={{
              title: t`Spłata`,
              presentation: 'formSheet',
              sheetAllowedDetents: [0.75, 1],
              sheetGrabberVisible: true,
              headerShown: false,
            }}
          />
          <Stack.Screen name="activity" options={{ title: t`Aktywność` }} />
          <Stack.Screen name="profile/index" options={{ title: t`Profil` }} />
          <Stack.Screen name="profile/account" options={{ title: t`Konto` }} />
          <Stack.Screen name="profile/payout-details" options={{ title: t`Dane do spłaty` }} />
          <Stack.Screen name="profile/notifications" options={{ title: t`Powiadomienia` }} />
          <Stack.Screen name="profile/delete-account" options={{ title: t`Usuń konto` }} />
          <Stack.Screen name="groups/[groupId]/link" options={{ title: t`Link grupy` }} />
          <Stack.Screen name="groups/[groupId]/stats" options={{ title: t`Statystyki` }} />
          <Stack.Screen name="groups/[groupId]/history" options={{ title: t`Historia zmian` }} />
          {/* Content reporting (#27, #220) + admin panel. */}
          <Stack.Screen
            name="report"
            options={{
              title: t`Zgłoś`,
              presentation: 'formSheet',
              sheetAllowedDetents: [0.75, 1],
              sheetGrabberVisible: true,
              headerShown: false,
            }}
          />
          <Stack.Screen
            name="feedback"
            options={{
              title: t`Podziel się opinią`,
              presentation: 'formSheet',
              sheetAllowedDetents: [0.75, 1],
              sheetGrabberVisible: true,
              headerShown: false,
            }}
          />
          {/* Tabwick Premium (ADR-0037), from Profile or over the receipt photo. */}
          <Stack.Screen
            name="premium"
            options={{
              title: t`Tabwick Premium`,
              presentation: 'formSheet',
              sheetAllowedDetents: [0.75, 1],
              sheetGrabberVisible: true,
              headerShown: false,
            }}
          />
          <Stack.Screen name="admin" options={{ title: t`Panel administratora` }} />
        </Stack.Protected>
        {/*
          "Dodaj osoby" (#150): on top of the Conversation after creating a synced
          group, and from its "only you" banner (also in a local group, without the link).
        */}
        <Stack.Screen
          name="groups/[groupId]/add-people"
          options={{
            title: t`Dodaj osoby`,
            presentation: 'formSheet',
            sheetAllowedDetents: [1],
            sheetGrabberVisible: true,
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="groups/[groupId]/member"
          options={{
            title: t`Osoba`,
            presentation: 'formSheet',
            sheetAllowedDetents: 'fitToContents',
            sheetGrabberVisible: true,
            headerShown: false,
          }}
        />
      </Stack>
    </>
  );
}

/** What only an account has: pending group-link joins and push notifications. */
function AccountEffects() {
  usePendingJoin();
  usePushNotifications();
  return null;
}
