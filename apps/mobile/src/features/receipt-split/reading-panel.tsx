import { useLingui } from '@lingui/react/macro';
import { Text } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { Button } from '@/components/button';

/** Offers reading the receipt before any amount is on it; says where the photo goes before it is sent. */
export function ReadingPanel({
  reading,
  problem,
  onRead,
}: {
  reading: boolean;
  problem: string | null;
  onRead: () => void;
}) {
  const { t } = useLingui();
  return (
    <>
      <Text style={styles.text}>
        {reading
          ? t`Odczytuję pozycje. To może potrwać kilkanaście sekund.`
          : t`Po stuknięciu wyślemy zdjęcie do OVHcloud, które odczyta pozycje. Możesz też wpisać kwoty ręcznie: stuknij w zdjęcie.`}
      </Text>
      {problem ? <Text style={styles.error}>{problem}</Text> : null}
      <Button label={t`Odczytaj kwoty`} onPress={onRead} loading={reading} />
    </>
  );
}

const styles = StyleSheet.create((theme) => ({
  text: {
    fontSize: theme.font.sizeSm,
    color: theme.colors.textMuted,
  },
  error: {
    fontSize: theme.font.sizeSm,
    color: theme.colors.negative,
  },
}));
