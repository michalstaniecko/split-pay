import { useLingui } from '@lingui/react/macro';
import { Text, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { useFormatters } from '@/i18n/use-formatters';
import type { PersonView } from './people';
import { signedAmount } from './signed-amount';

/** A person's balance, one line per currency: "+78,30 zł" they pay me, "−64,00 zł" I pay them. */
export function NetAmounts({
  person: { balances, uncounted },
  align = 'start',
}: {
  person: Pick<PersonView, 'balances' | 'uncounted'>;
  align?: 'start' | 'end';
}) {
  const { t } = useLingui();
  const format = useFormatters();
  return (
    <View style={align === 'end' && styles.end}>
      {balances.length === 0 ? (
        <Text style={styles.settled}>{uncounted.length > 0 ? t`nie policzono` : t`rozliczone`}</Text>
      ) : (
        balances.map(({ currency, net }) => (
          <Text key={currency} style={[styles.amount, net > 0 && styles.positive, net < 0 && styles.negative]}>
            {signedAmount(net, format.amount(Math.abs(net), currency))}
          </Text>
        ))
      )}
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  end: {
    alignItems: 'flex-end',
  },
  amount: {
    fontSize: theme.font.sizeMd,
    fontWeight: theme.font.weightBold,
    color: theme.colors.text,
  },
  positive: {
    color: theme.colors.positive,
  },
  negative: {
    color: theme.colors.negative,
  },
  settled: {
    fontSize: theme.font.sizeSm,
    color: theme.colors.textMuted,
  },
}));
