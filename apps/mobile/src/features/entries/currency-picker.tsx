import { useLingui } from '@lingui/react/macro';
import type { CurrencyCode } from '@split-pay/shared';
import { Modal, Pressable, Text, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

/**
 * The entry currency picker of the full expense form (#149), opened from the
 * amount's currency suffix: a small sheet over the form (like the bubble's
 * actions menu), so the form keeps its state. Picking a currency closes it.
 */
export function CurrencyPicker({
  visible,
  currencies,
  selected,
  onSelect,
  onClose,
}: {
  visible: boolean;
  currencies: readonly CurrencyCode[];
  selected: CurrencyCode;
  onSelect: (currency: CurrencyCode) => void;
  onClose: () => void;
}) {
  const { t } = useLingui();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityRole="button" accessibilityLabel={t`Zamknij`}>
        {/* A press inside the card must not reach the backdrop. */}
        <Pressable style={styles.card} accessibilityViewIsModal onPress={() => {}} accessible={false}>
          <Text style={styles.title}>{t`Waluta`}</Text>
          <View style={styles.chips} accessibilityRole="radiogroup" accessibilityLabel={t`Waluta`}>
            {currencies.map((currency) => {
              const checked = currency === selected;
              return (
                <Pressable
                  key={currency}
                  accessibilityRole="radio"
                  accessibilityState={{ checked }}
                  onPress={() => {
                    onClose();
                    if (!checked) onSelect(currency);
                  }}
                  style={({ pressed }) => [styles.chip, checked && styles.chipSelected, pressed && styles.pressed]}>
                  <Text style={styles.chipLabel}>{currency}</Text>
                </Pressable>
              );
            })}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create((theme) => ({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    padding: theme.space(4),
    paddingBottom: theme.space(10),
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
  },
  card: {
    gap: theme.space(3),
    padding: theme.space(4),
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.surface,
  },
  title: {
    fontSize: theme.font.sizeSm,
    color: theme.colors.textMuted,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.space(2),
  },
  chip: {
    minHeight: 44,
    minWidth: 64,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.space(3),
    borderRadius: theme.radius.pill,
    borderWidth: 2,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.background,
  },
  chipSelected: {
    borderColor: theme.colors.primary,
  },
  pressed: {
    opacity: 0.6,
  },
  chipLabel: {
    fontSize: theme.font.sizeSm,
    color: theme.colors.text,
  },
}));
