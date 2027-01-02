import { useLingui } from '@lingui/react/macro';
import { Text } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { Button } from '@/components/button';
import { PanelFrame } from './panel-frame';

/** In place of `ReadingPanel` without premium access (ADR-0037); typing the amounts by hand stays free. */
export function PremiumReadingPanel({ onOpenPremium }: { onOpenPremium: () => void }) {
  const { t } = useLingui();
  return (
    <PanelFrame actions={<Button label={t`Zobacz Premium`} onPress={onOpenPremium} />}>
      <Text style={styles.text}>
        {t`Odczyt kwot ze zdjęcia to funkcja Premium. Za darmo możesz wpisać kwoty ręcznie: stuknij w zdjęcie.`}
      </Text>
    </PanelFrame>
  );
}

const styles = StyleSheet.create((theme) => ({
  text: {
    fontSize: theme.font.sizeSm,
    color: theme.colors.textMuted,
  },
}));
