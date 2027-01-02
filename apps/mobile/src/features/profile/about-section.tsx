import { useLingui } from '@lingui/react/macro';
import Constants from 'expo-constants';
import { openURL } from 'expo-linking';
import { Text, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { legalPageUrl } from '@/features/legal/legal-pages';
import { usesStagingApi } from '@/lib/api-environment';

export const sourceRepositoryUrl = 'https://github.com/michalstaniecko/split-pay';

export const appVersion = Constants.expoConfig?.version ?? '–';

/**
 * About (Profile and Settings): version, licence, source code, privacy policy and terms
 * (in the app's language). Deliberately no sponsor or
 * payment link — those live only on the web and in the README (ADR-0011).
 */
export function AboutSection() {
  const { t, i18n } = useLingui();

  return (
    <View style={styles.container}>
      <Text style={styles.text}>{t`Tabwick, wersja ${appVersion}`}</Text>
      {usesStagingApi ? (
        <Text style={styles.warning}>{t`Wersja testowa: łączy się z API staging, nie z produkcją.`}</Text>
      ) : null}
      <Text style={styles.text}>{t`Licencja: GNU AGPL v3`}</Text>
      <Text style={styles.link} accessibilityRole="link" onPress={() => void openURL(sourceRepositoryUrl)}>
        {t`Kod źródłowy na GitHubie`}
      </Text>
      <Text
        style={styles.link}
        accessibilityRole="link"
        onPress={() => void openURL(legalPageUrl('privacy', i18n.locale))}
      >
        {t`Polityka prywatności`}
      </Text>
      <Text style={styles.link} accessibilityRole="link" onPress={() => void openURL(legalPageUrl('terms', i18n.locale))}>
        {t`Regulamin`}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  container: {
    alignSelf: 'stretch',
    gap: theme.space(1),
  },
  text: {
    fontSize: theme.font.sizeMd,
    color: theme.colors.text,
  },
  warning: {
    fontSize: theme.font.sizeMd,
    fontWeight: theme.font.weightBold,
    color: theme.colors.negative,
  },
  link: {
    fontSize: theme.font.sizeMd,
    color: theme.colors.primary,
    textDecorationLine: 'underline',
    paddingVertical: theme.space(1),
  },
}));
