import { useLingui } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { Text, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { SettingsPage } from '@/components/settings-page';
import { AvatarSection } from '@/features/photos/avatar-section';
import { meQuery } from '@/features/profile/me-query';
import { authClient } from '@/lib/auth-client';

export default function AccountScreen() {
  const { t } = useLingui();
  const { data: session } = authClient.useSession();
  const me = useQuery(meQuery());
  // The stored session shows the email at once (also offline); the API confirms it.
  const email = me.data?.email ?? session?.user.email;
  return (
    <SettingsPage>
      <AvatarSection />
      <View style={styles.account}>
        <Text style={styles.label}>{t`Zalogowano jako`}</Text>
        <Text style={styles.email} selectable>
          {email}
        </Text>
      </View>
    </SettingsPage>
  );
}

const styles = StyleSheet.create((theme) => ({
  account: {
    gap: theme.space(1),
  },
  label: {
    fontSize: theme.font.sizeSm,
    color: theme.colors.textMuted,
  },
  email: {
    fontSize: theme.font.sizeMd,
    fontWeight: theme.font.weightBold,
    color: theme.colors.text,
  },
}));
