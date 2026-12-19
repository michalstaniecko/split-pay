import { useLingui } from '@lingui/react/macro';
import { isAppPlatform } from '@split-pay/shared';
import Constants from 'expo-constants';
import { openURL } from 'expo-linking';
import { Platform, ScrollView, Text, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { Button } from '@/components/button';
import { webUrl } from '@/lib/web-url';
import { storePageUrl } from './store-page';

/** Store listings, inlined at build time like the web footer's. */
const updatePageUrl = isAppPlatform(Platform.OS)
  ? storePageUrl(Platform.OS, {
      appStore: process.env.EXPO_PUBLIC_APP_STORE_URL,
      playStore: process.env.EXPO_PUBLIC_PLAY_STORE_URL,
      androidPackage: Constants.expoConfig?.android?.package,
      website: webUrl,
    })
  : undefined;

/**
 * "Zaktualizuj aplikację" (ADR-0033): the only screen of a build below the
 * API's minimum version. It cannot be dismissed. Changes waiting in the outbox
 * stay on the device and are sent after the update.
 */
export function UpdateRequiredScreen() {
  const { t } = useLingui();
  return (
    <ScrollView contentContainerStyle={styles.scroll}>
      <View style={styles.content}>
        <Text style={styles.title} accessibilityRole="header">
          {t`Zaktualizuj aplikację`}
        </Text>
        <Text style={styles.body}>
          {t`Ta wersja aplikacji nie jest już obsługiwana. Zaktualizuj ją, żeby dalej korzystać z grup. Zmiany zapisane bez internetu zostaną wysłane po aktualizacji.`}
        </Text>
        {updatePageUrl ? <Button label={t`Zaktualizuj`} onPress={() => void openURL(updatePageUrl)} /> : null}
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
