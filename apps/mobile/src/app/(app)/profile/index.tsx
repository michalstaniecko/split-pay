import { plural } from '@lingui/core/macro';
import { useLingui } from '@lingui/react/macro';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, Text } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { useLanguageSummary } from '@/components/language-picker';
import { ListGroup } from '@/components/list-group';
import { ListRow } from '@/components/list-row';
import { SettingsPage } from '@/components/settings-page';
import { usePrivacyOptions } from '@/features/ads/ad-consent';
import { useFeatureFlags } from '@/features/flags/feature-flags';
import { notificationSettingQuery } from '@/features/notifications/notifications-query';
import { unregisterFromPush } from '@/features/notifications/push';
import { localDatabases } from '@/features/offline/local-session';
import { countUnsentChanges } from '@/features/offline/outbox';
import { mayDeleteCache } from '@/features/offline/sign-out';
import { flushNow } from '@/features/offline/sync';
import { MemberAvatar } from '@/features/photos/member-avatar';
import { myAvatarQuery } from '@/features/photos/photos-query';
import { usePremiumSummary } from '@/features/premium/premium-summary';
import { appVersion } from '@/features/profile/about-section';
import { meQuery } from '@/features/profile/me-query';
import { myPayoutDetailsQuery } from '@/features/profile/payout-details-query';
import { maskedPayoutDetails } from '@/features/profile/payout-details-summary';
import { useThemeSummary } from '@/features/theme/theme-picker';
import { authClient } from '@/lib/auth-client';

export default function ProfileScreen() {
  const { t } = useLingui();
  const queryClient = useQueryClient();
  const { data: session } = authClient.useSession();
  const userId = session?.user.id;
  const me = useQuery(meQuery());
  const avatar = useQuery(myAvatarQuery());
  const payoutDetails = useQuery(myPayoutDetailsQuery());
  const notifications = useQuery(notificationSettingQuery());
  const privacyOptions = usePrivacyOptions();
  const languageSummary = useLanguageSummary();
  const themeSummary = useThemeSummary();
  const premiumSummary = usePremiumSummary(me.data?.premium);
  const flags = useFeatureFlags();
  const [signingOut, setSigningOut] = useState(false);
  // The stored session shows the email at once (also offline); the API confirms it.
  const email = me.data?.email ?? session?.user.email ?? '';
  const name = session?.user.name.trim() ?? '';

  // Signing out deletes the account's cache and outbox (local groups stay, ADR-0021):
  // unsent changes are sent first, and only lost after a confirmation.
  const confirmDiscard = (count: number) =>
    new Promise<boolean>((resolve) =>
      Alert.alert(
        t`Wylogować się?`,
        t`${plural(count, {
          one: '# zmiana z tego telefonu nie została jeszcze wysłana i po wylogowaniu przepadnie.',
          few: '# zmiany z tego telefonu nie zostały jeszcze wysłane i po wylogowaniu przepadną.',
          many: '# zmian z tego telefonu nie zostało jeszcze wysłanych i po wylogowaniu przepadną.',
          other: '# zmiany z tego telefonu nie zostały jeszcze wysłane i po wylogowaniu przepadną.',
        })}`,
        [
          { text: t`Anuluj`, style: 'cancel', onPress: () => resolve(false) },
          { text: t`Wyloguj się`, style: 'destructive', onPress: () => resolve(true) },
        ],
        { cancelable: true, onDismiss: () => resolve(false) },
      ),
    );

  const signOut = async () => {
    setSigningOut(true);
    try {
      const db = await localDatabases.userDb().catch(() => null);
      const proceed =
        !db || (await mayDeleteCache({ unsentChanges: () => countUnsentChanges(db), sync: flushNow, confirmDiscard }));
      if (!proceed) return;
      // This phone stops getting the account's pushes (the API also drops the token with the session).
      await unregisterFromPush();
      await authClient.signOut();
      // Nothing from this account may leak into the next one.
      queryClient.clear();
      if (userId) await localDatabases.forgetUser(userId).catch(() => undefined);
    } finally {
      setSigningOut(false);
    }
  };

  const payoutSummary = payoutDetails.data ? (maskedPayoutDetails(payoutDetails.data) ?? t`Brak`) : undefined;
  const notificationsSummary = notifications.data
    ? notifications.data.enabled
      ? t`Włączone`
      : t`Wyłączone`
    : undefined;

  return (
    <SettingsPage>
      <ListGroup>
        <ListRow
          kind="link"
          label={name || email}
          hint={name ? email : undefined}
          leading={<MemberAvatar name={name || email || '?'} url={avatar.data?.url} size={40} filled />}
          onPress={() => router.push('/profile/account')}
        />
      </ListGroup>
      {flags.premium ? (
        <ListGroup>
          <ListRow
            kind="link"
            label={t`Tabwick Premium`}
            value={premiumSummary}
            onPress={() => router.push('/premium')}
          />
        </ListGroup>
      ) : null}
      <ListGroup>
        <ListRow
          kind="link"
          label={t`Dane do spłaty`}
          value={payoutSummary}
          onPress={() => router.push('/profile/payout-details')}
        />
        <ListRow
          kind="link"
          label={t`Powiadomienia`}
          value={notificationsSummary}
          onPress={() => router.push('/profile/notifications')}
        />
        <ListRow kind="link" label={t`Język`} value={languageSummary} onPress={() => router.push('/settings/language')} />
        <ListRow kind="link" label={t`Motyw`} value={themeSummary} onPress={() => router.push('/settings/theme')} />
      </ListGroup>
      <ListGroup>
        {/* Only when Google UMP requires a way back to the ad consent form (#137). */}
        {privacyOptions.required ? (
          <ListRow kind="link" label={t`Prywatność reklam`} onPress={() => void privacyOptions.open()} />
        ) : null}
        <ListRow kind="link" label={t`Jak to działa`} onPress={() => router.push('/settings/how-it-works')} />
        <ListRow kind="link" label={t`Podziel się opinią`} onPress={() => router.push('/feedback')} />
        <ListRow kind="link" label={t`O aplikacji`} value={appVersion} onPress={() => router.push('/settings/about')} />
        {/* Admins only (ADMIN_EMAILS on the API, #27). */}
        {me.data?.isAdmin ? (
          <ListRow kind="link" label={t`Panel administratora`} onPress={() => router.push('/admin')} />
        ) : null}
      </ListGroup>
      <ListGroup>
        <ListRow
          kind="action"
          tone="destructive"
          label={t`Wyloguj się`}
          loading={signingOut}
          onPress={() => void signOut()}
        />
      </ListGroup>
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push('/profile/delete-account')}
        style={({ pressed }) => [styles.deleteAccount, pressed && styles.pressed]}>
        <Text style={styles.deleteAccountLabel}>{t`Usuń konto…`}</Text>
      </Pressable>
    </SettingsPage>
  );
}

const styles = StyleSheet.create((theme) => ({
  deleteAccount: {
    alignSelf: 'center',
    justifyContent: 'center',
    minHeight: 44,
    paddingHorizontal: theme.space(3),
  },
  deleteAccountLabel: {
    fontSize: theme.font.sizeSm,
    color: theme.colors.textMuted,
  },
  pressed: {
    opacity: 0.6,
  },
}));
