import { useLingui } from '@lingui/react/macro';
import type { CurrencyCode } from '@split-pay/shared';
import { Text, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { useFormatters } from '@/i18n/use-formatters';
import { balanceState } from './balances';

/**
 * My balance at the end of an inbox row: the amount in the balance banner's
 * colour over what it means. The row's own accessibility label reads it.
 */
export function InboxRowBalance({ balance, baseCurrency }: { balance: number; baseCurrency: CurrencyCode }) {
  const { t } = useLingui();
  const format = useFormatters();
  const state = balanceState(balance);
  if (state.kind === 'settled') return <Text style={styles.caption}>{t`rozliczone`}</Text>;
  return (
    <View style={styles.container}>
      <Text style={[styles.amount, state.kind === 'owe' ? styles.owe : styles.owed]} numberOfLines={1} adjustsFontSizeToFit>
        {format.amount(state.amount, baseCurrency)}
      </Text>
      <Text style={styles.caption}>{state.kind === 'owe' ? t`do oddania` : t`należy ci się`}</Text>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  container: {
    flexShrink: 0,
    maxWidth: '45%',
    alignItems: 'flex-end',
    gap: theme.space(1),
  },
  amount: {
    fontSize: theme.font.sizeMd,
    fontWeight: theme.font.weightBold,
  },
  owe: {
    color: theme.colors.negative,
  },
  owed: {
    color: theme.colors.positive,
  },
  caption: {
    fontSize: theme.font.sizeSm,
    color: theme.colors.textMuted,
  },
}));
