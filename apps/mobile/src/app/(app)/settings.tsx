import { useLingui } from '@lingui/react/macro';
import { router } from 'expo-router';
import { ScrollView } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { Button } from '@/components/button';
import { LanguagePicker } from '@/components/language-picker';
import { PlaceholderScreen } from '@/components/placeholder-screen';
import { PrivacyOptionsButton } from '@/features/ads/privacy-options-button';
import { AboutSection } from '@/features/profile/about-section';
import { ThemePicker } from '@/features/theme/theme-picker';

/**
 * Settings without an account (ADR-0021): what Profile offers that needs no
 * account — language, theme, the ad privacy options (#137, only when Google
 * UMP requires them) and About. Opened from the inbox header's gear.
 */
export default function SettingsScreen() {
  const { t } = useLingui();
  return (
    <ScrollView contentContainerStyle={styles.scroll}>
      <PlaceholderScreen title={t`Ustawienia`} paddingBottom={56}>
        <LanguagePicker />
        <ThemePicker />
        <PrivacyOptionsButton />
        <Button variant="secondary" label={t`Zaloguj się`} onPress={() => router.push('/sign-in')} />
        <AboutSection />
      </PlaceholderScreen>
    </ScrollView>
  );
}

const styles = StyleSheet.create(() => ({
  scroll: {
    flexGrow: 1,
  },
}));
