import { useLingui } from '@lingui/react/macro';
import { Category } from '@split-pay/shared';
import { Pressable, Text, View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { CategoryIcon } from './category-icon-view';
import { useEntryLabels } from './use-entry-labels';

/** The categories in two columns, as the content of a `FormPanel`. */
export function CategoryPicker({ selected, onPick }: { selected: Category | null; onPick: (category: Category) => void }) {
  const { t } = useLingui();
  const { theme } = useUnistyles();
  const labels = useEntryLabels();
  return (
    <View style={styles.grid} accessibilityRole="radiogroup" accessibilityLabel={t`Kategoria`}>
      {Category.options.map((category) => (
        <Pressable
          key={category}
          accessibilityRole="radio"
          accessibilityState={{ checked: category === selected }}
          onPress={() => onPick(category)}
          style={({ pressed }) => [
            styles.option,
            category === selected && styles.optionSelected,
            pressed && styles.pressed,
          ]}>
          <CategoryIcon category={category} size={theme.font.sizeMd} />
          <Text style={styles.label}>{labels.category[category]}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.space(2),
  },
  option: {
    flexGrow: 1,
    flexBasis: '45%',
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space(2),
    paddingHorizontal: theme.space(3),
    borderRadius: theme.radius.md,
    borderWidth: 2,
    borderColor: theme.colors.border,
  },
  optionSelected: {
    borderColor: theme.colors.primary,
  },
  label: {
    flexShrink: 1,
    fontSize: theme.font.sizeSm,
    color: theme.colors.text,
  },
  pressed: {
    opacity: 0.6,
  },
}));
