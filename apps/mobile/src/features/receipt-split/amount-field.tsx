import { Pressable, Text, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

/** The amount the keypad writes into, with suggestions for it. */
export function AmountField({
  title,
  amount,
  active = true,
  onPress,
  suggestions,
}: {
  title: string;
  amount: string;
  active?: boolean;
  onPress?: () => void;
  suggestions: readonly { label: string; onPress: () => void }[];
}) {
  return (
    <View style={styles.field}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${title}, ${amount}`}
        accessibilityState={{ selected: active }}
        onPress={onPress}
        style={styles.row}>
        <Text style={styles.title} numberOfLines={2}>
          {title}
        </Text>
        <Text style={[styles.amount, active && styles.amountActive]}>{amount}</Text>
      </Pressable>
      {suggestions.map((suggestion) => (
        <Pressable
          key={suggestion.label}
          accessibilityRole="button"
          onPress={suggestion.onPress}
          style={({ pressed }) => [styles.suggestion, pressed && styles.pressed]}>
          <Text style={styles.suggestionLabel}>{suggestion.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  field: {
    gap: theme.space(2),
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.space(3),
    minHeight: 44,
  },
  title: {
    flex: 1,
    fontSize: theme.font.sizeMd,
    color: theme.colors.text,
  },
  amount: {
    fontSize: theme.font.sizeLg,
    fontWeight: theme.font.weightBold,
    color: theme.colors.text,
    paddingHorizontal: theme.space(2),
    paddingVertical: theme.space(1),
    borderBottomWidth: 2,
    borderColor: 'transparent',
  },
  amountActive: {
    borderColor: theme.colors.primary,
  },
  suggestion: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: theme.space(3),
    borderRadius: theme.radius.pill,
    borderWidth: 1,
    borderColor: theme.colors.primary,
  },
  suggestionLabel: {
    fontSize: theme.font.sizeSm,
    fontWeight: theme.font.weightBold,
    color: theme.colors.primary,
  },
  pressed: {
    opacity: 0.6,
  },
}));
