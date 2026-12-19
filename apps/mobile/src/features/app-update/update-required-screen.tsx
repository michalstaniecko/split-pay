import { useLingui } from '@lingui/react/macro';
import { openURL } from 'expo-linking';
import { ScrollView, Text, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { Button } from '@/components/button';
import { thisBuildStorePage } from './this-build';

/**
 * "Zaktualizuj aplikację" (ADR-0033): the only screen of a build below the
 * API's minimum version. It cannot be dismissed. Changes waiting in the outbox
 * stay on the device and are sent after the update.
 */
export function UpdateRequiredScreen() {
  const { t } = useLingui();
  const storePage = thisBuildStorePage;
  return (
    <ScrollView contentContainerStyle={styles.scroll}>
      <View style={styles.content}>
        <Text style={styles.title} accessibilityRole="header">
          {t`Zaktualizuj aplikację`}
        </Text>
        <Text style={styles.body}>
          {t`Ta wersja aplikacji nie jest już obsługiwana. Zaktualizuj ją, żeby dalej korzystać z grup. Zmiany zapisane bez internetu zostaną wysłane po aktualizacji.`}
        </Text>
        {storePage ? <Button label={t`Zaktualizuj`} onPress={() => void openURL(storePage)} /> : null}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create((theme, rt) => ({
  scroll: {
    flexGrow: 1,
    backgroundColor: theme.colors.background,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    gap: theme.space(3),
    paddingTop: rt.insets.top + theme.space(6),
    paddingBottom: rt.insets.bottom + theme.space(6),
    paddingHorizontal: theme.space(6),
    maxWidth: 480,
    width: '100%',
    alignSelf: 'center',
  },
  title: {
    fontSize: theme.font.sizeXl,
    fontWeight: theme.font.weightBold,
    color: theme.colors.text,
  },
  body: {
    fontSize: theme.font.sizeMd,
    color: theme.colors.text,
  },
}));
