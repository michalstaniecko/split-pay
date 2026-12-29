import { useLingui } from '@lingui/react/macro';
import { router } from 'expo-router';
import { Text } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { Button } from '@/components/button';
import { useLanguageSummary } from '@/components/language-picker';
import { ListGroup } from '@/components/list-group';
import { ListRow } from '@/components/list-row';
import { Section } from '@/components/section';
import { SettingsPage } from '@/components/settings-page';
import { usePrivacyOptions } from '@/features/ads/ad-consent';
import { appVersion } from '@/features/profile/about-section';
import { useThemeSummary } from '@/features/theme/theme-picker';

/**
 * Settings without an account (ADR-0021), opened from the inbox header's
 * gear: signing in first, then what Profile offers that needs no account,
 * sharing Profile's subpages.
 */
export default function SettingsScreen() {
  const { t } = useLingui();
  const privacyOptions = usePrivacyOptions();
  const languageSummary = useLanguageSummary();
  const themeSummary = useThemeSummary();
  return (
    <SettingsPage>
      <Section title={t`Synchronizuj grupy między telefonami`}>
        <Text style={styles.hint}>{t`Zaloguj się, żeby zapraszać znajomych i mieć grupy na każdym urządzeniu.`}</Text>
        <Button label={t`Zaloguj się`} onPress={() => router.push('/sign-in')} />
      </Section>
      <ListGroup>
        <ListRow kind="link" label={t`Język`} value={languageSummary} onPress={() => router.push('/settings/language')} />
        <ListRow kind="link" label={t`Motyw`} value={themeSummary} onPress={() => router.push('/settings/theme')} />
      </ListGroup>
      <ListGroup>
        {/* Only when Google UMP requires a way back to the ad consent form (#137). */}
        {privacyOptions.required ? (
          <ListRow kind="link" label={t`Prywatność reklam`} onPress={() => void privacyOptions.open()} />
        ) : null}
        <ListRow kind="link" label={t`Jak to działa`} onPress={() => router.push('/settings/how-it-works')} />
        <ListRow kind="link" label={t`O aplikacji`} value={appVersion} onPress={() => router.push('/settings/about')} />
      </ListGroup>
    </SettingsPage>
  );
}

const styles = StyleSheet.create((theme) => ({
  hint: {
    fontSize: theme.font.sizeSm,
    color: theme.colors.textMuted,
  },
}));
