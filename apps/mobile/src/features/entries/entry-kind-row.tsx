import { useLingui } from '@lingui/react/macro';
import { Pressable, Text, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import type { ExpenseFormKind } from './expense-draft';

/** Expense or income (#13), switched in place. */
export function EntryKindRow({ kind, onChange }: { kind: ExpenseFormKind; onChange: (kind: ExpenseFormKind) => void }) {
  const { t } = useLingui();
  const options: { value: ExpenseFormKind; label: string }[] = [
    { value: 'expense', label: t`Wydatek` },
    { value: 'income', label: t`Wpływ` },
  ];
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{t`Rodzaj`}</Text>
      <View style={styles.options} accessibilityRole="radiogroup" accessibilityLabel={t`Rodzaj wpisu`}>
        {options.map(({ value, label }) => {
          const selected = value === kind;
          return (
            <Pressable
              key={value}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              hitSlop={{ top: 6, bottom: 6 }}
              onPress={() => onChange(value)}
              style={[styles.option, selected && styles.optionSelected]}>
              <Text style={[styles.optionLabel, selected && styles.optionLabelSelected]}>{label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space(3),
    minHeight: 52,
    paddingHorizontal: theme.space(4),
    paddingVertical: theme.space(2),
  },
  label: {
    flex: 1,
    fontSize: theme.font.sizeMd,
    color: theme.colors.text,
  },
  options: {
    flexDirection: 'row',
    padding: theme.space(0.5),
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.border,
  },
  option: {
    minHeight: 34,
    justifyContent: 'center',
    paddingHorizontal: theme.space(4),
    borderRadius: theme.radius.pill,
  },
  optionSelected: {
    backgroundColor: theme.colors.surface,
  },
  optionLabel: {
    fontSize: theme.font.sizeSm,
    color: theme.colors.textMuted,
  },
  optionLabelSelected: {
    fontWeight: theme.font.weightBold,
    color: theme.colors.text,
  },
}));
