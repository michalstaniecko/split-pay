import { useLingui } from '@lingui/react/macro';
import { Pressable, Text, View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { Icon } from '@/components/icon';
import { ListGroup } from '@/components/list-group';
import { TextInput } from '@/components/text-input';

/** The exchange rate of an entry in a foreign currency (#14). */
export interface RateField {
  baseCurrency: string;
  value: string;
  /** Where the prefilled rate comes from, or that it has to be typed. */
  source: string;
  /** The amount converted at the rate; `null` while incomplete. */
  converted: string | null;
  error: string | null;
  onChange: (rate: string) => void;
}

/** What is always typed by hand: the amount with its currency, the rate if foreign, and the title. */
export function ExpenseAmountCard({
  amount,
  currency,
  title,
  rate,
  amountError,
  titleError,
  onChangeAmount,
  onChangeTitle,
  onPressCurrency,
}: {
  amount: string;
  currency: string;
  title: string;
  /** `null` in the group's base currency. */
  rate: RateField | null;
  amountError: string | null;
  titleError: string | null;
  onChangeAmount: (text: string) => void;
  onChangeTitle: (text: string) => void;
  /** Omitted where the currency can't be changed (a local group, ADR-0021). */
  onPressCurrency?: (() => void) | undefined;
}) {
  const { t } = useLingui();
  const { theme } = useUnistyles();
  const baseCurrency = rate?.baseCurrency ?? currency;
  const rateLabel = t`Kurs: 1 ${currency} = ? ${baseCurrency}`;
  return (
    <ListGroup>
      <View style={styles.block}>
        <View style={styles.line}>
          <TextInput
            value={amount}
            onChangeText={onChangeAmount}
            placeholder="0"
            accessibilityLabel={t`Kwota`}
            placeholderTextColor={theme.colors.textMuted}
            keyboardType="decimal-pad"
            style={styles.amountInput}
          />
          {onPressCurrency ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t`Waluta: ${currency}. Zmień walutę`}
              hitSlop={8}
              onPress={onPressCurrency}
              style={({ pressed }) => [styles.currencyButton, pressed && styles.pressed]}>
              <Text style={styles.currencyPickable}>{currency}</Text>
              <Icon name="ChevronDown" size={theme.font.sizeMd} color={theme.colors.primary} />
            </Pressable>
          ) : (
            <Text style={styles.muted}>{currency}</Text>
          )}
        </View>
        {amountError ? <Text style={styles.error}>{amountError}</Text> : null}
      </View>
      {rate ? (
        <View style={styles.block}>
          <View style={styles.line}>
            <Text style={styles.rateLabel}>{rateLabel}</Text>
            <TextInput
              value={rate.value}
              onChangeText={rate.onChange}
              placeholder="4,3215"
              accessibilityLabel={rateLabel}
              placeholderTextColor={theme.colors.textMuted}
              keyboardType="decimal-pad"
              maxLength={20}
              style={styles.rateInput}
            />
          </View>
          <Text style={rate.error ? styles.error : styles.muted}>
            {rate.error ?? [rate.converted === null ? null : `≈ ${rate.converted}`, rate.source].filter(Boolean).join(' · ')}
          </Text>
        </View>
      ) : null}
      <View style={styles.block}>
        <TextInput
          value={title}
          onChangeText={onChangeTitle}
          placeholder={t`Za co?`}
          accessibilityLabel={t`Tytuł`}
          placeholderTextColor={theme.colors.textMuted}
          maxLength={120}
          style={styles.titleInput}
        />
        {titleError ? <Text style={styles.error}>{titleError}</Text> : null}
      </View>
    </ListGroup>
  );
}

const styles = StyleSheet.create((theme) => ({
  block: {
    paddingHorizontal: theme.space(4),
    paddingVertical: theme.space(1),
  },
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space(2),
  },
  amountInput: {
    flex: 1,
    minWidth: 0,
    minHeight: 56,
    paddingVertical: theme.space(1),
    fontSize: theme.font.sizeXl,
    fontWeight: theme.font.weightBold,
    color: theme.colors.text,
  },
  currencyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space(1),
    minHeight: 44,
    paddingStart: theme.space(2),
  },
  currencyPickable: {
    fontSize: theme.font.sizeMd,
    fontWeight: theme.font.weightBold,
    color: theme.colors.primary,
  },
  rateLabel: {
    flex: 1,
    fontSize: theme.font.sizeSm,
    color: theme.colors.textMuted,
  },
  rateInput: {
    width: 112,
    minHeight: 40,
    paddingHorizontal: theme.space(2),
    paddingVertical: theme.space(1),
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.background,
    fontSize: theme.font.sizeMd,
    color: theme.colors.text,
  },
  titleInput: {
    minHeight: 44,
    fontSize: theme.font.sizeMd,
    color: theme.colors.text,
  },
  muted: {
    paddingBottom: theme.space(1),
    fontSize: theme.font.sizeSm,
    color: theme.colors.textMuted,
  },
  error: {
    paddingBottom: theme.space(1),
    fontSize: theme.font.sizeSm,
    color: theme.colors.negative,
  },
  pressed: {
    opacity: 0.6,
  },
}));
