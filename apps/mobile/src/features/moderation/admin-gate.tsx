import { useLingui } from '@lingui/react/macro';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { type ReactNode, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { Button } from '@/components/button';
import { meQuery } from '@/features/profile/me-query';
import { openDownloadApp } from '@/features/web-view/web-footer';
import { authClient } from '@/lib/auth-client';

/** Signs out and forgets every cached answer; the root layout then shows sign-in. */
export function useSignOut() {
  const queryClient = useQueryClient();
  const [signingOut, setSigningOut] = useState(false);
  const signOut = async () => {
    setSigningOut(true);
    try {
      await authClient.signOut();
      queryClient.clear();
    } finally {
      setSigningOut(false);
    }
  };
  return { signOut: () => void signOut(), signingOut };
}

/**
 * The web's signed-in area is the admin panel only (ADR-0028): a signed-in
 * account that is not on `ADMIN_EMAILS` sees "only for administrators" with
 * sign-out and the app download. UX only — the API's `requireAdmin` is the
 * real gate.
 */
export function AdminGate({ children }: { children: ReactNode }) {
  const { t } = useLingui();
  const { theme } = useUnistyles();
  const me = useQuery(meQuery());
  const { signOut, signingOut } = useSignOut();

  if (me.isPending) {
    return <ActivityIndicator style={styles.loading} color={theme.colors.primary} />;
  }
  if (me.isError) {
    return (
      <View style={styles.content}>
        <Text style={styles.body}>{t`Nie udało się sprawdzić konta.`}</Text>
        <Button label={t`Spróbuj ponownie`} onPress={() => void me.refetch()} />
        <Button variant="destructive" label={t`Wyloguj się`} loading={signingOut} onPress={signOut} />
      </View>
    );
  }
  if (!me.data.isAdmin) {
    return (
      <View style={styles.content}>
        <Text style={styles.body}>{t`Panel administratora jest dostępny tylko dla administratorów.`}</Text>
        {me.data.email ? (
          <Text style={styles.muted} selectable>
            {me.data.email}
          </Text>
        ) : null}
        <Button label={t`Pobierz aplikację`} onPress={openDownloadApp} />
        <Button variant="destructive" label={t`Wyloguj się`} loading={signingOut} onPress={signOut} />
      </View>
    );
  }
  return children;
}

const styles = StyleSheet.create((theme) => ({
  loading: {
    flex: 1,
    padding: theme.space(6),
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    gap: theme.space(3),
    padding: theme.space(6),
    maxWidth: 480,
    width: '100%',
    alignSelf: 'center',
  },
  body: {
    fontSize: theme.font.sizeMd,
    color: theme.colors.text,
  },
  muted: {
    fontSize: theme.font.sizeSm,
    color: theme.colors.textMuted,
  },
}));
