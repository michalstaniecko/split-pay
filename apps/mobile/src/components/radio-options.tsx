import { Pressable, Text, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

/** A single choice from a short list of full-width options; nothing chosen until the user picks. */
export function RadioOptions<T extends string>({
  label,
  options,
  selected,
  onSelect,
}: {
  /** What is being chosen, for screen readers. */
  label: string;
  options: readonly { value: T; label: string }[];
  selected: T | null;
  onSelect: (value: T) => void;
}) {
  return (
    <View style={styles.options} accessibilityRole="radiogroup" accessibilityLabel={label}>
      {options.map((option) => {
        const checked = option.value === selected;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityState={{ checked }}
            onPress={() => onSelect(option.value)}
            style={[styles.option, checked && styles.optionSelected]}>
            <Text style={[styles.text, checked && styles.labelSelected]}>{option.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  options: {
    gap: theme.space(2),
  },
  option: {
    paddingVertical: theme.space(3),
    paddingHorizontal: theme.space(4),
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  optionSelected: {
    borderColor: theme.colors.primary,
  },
  text: {
    fontSize: theme.font.sizeMd,
    color: theme.colors.text,
  },
  labelSelected: {
    fontWeight: theme.font.weightBold,
    color: theme.colors.primary,
  },
}));
