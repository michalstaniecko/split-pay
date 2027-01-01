import { useLingui } from '@lingui/react/macro';
import { Pressable, Text, View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { Icon } from '@/components/icon';
import type { KeypadKey } from './item-editor';

const ROWS: readonly (readonly KeypadKey[])[] = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['separator', '0', 'delete'],
];

/** Digits for an amount. Its own keypad, not the system keyboard, so the photo stays visible above it. */
export function AmountKeypad({ separator, onKey }: { separator: string; onKey: (key: KeypadKey) => void }) {
  const { t } = useLingui();
  const { theme } = useUnistyles();
  const accessibilityLabels: Partial<Record<KeypadKey, string>> = { separator: t`Separator dziesiętny`, delete: t`Skasuj cyfrę` };
  return (
    // Digits keep their order in a right-to-left layout.
    <View style={styles.keypad}>
      {ROWS.map((keys) => (
        <View key={keys[0]} style={styles.row}>
          {keys.map((key) => (
            <Pressable
              key={key}
              accessibilityRole="button"
              accessibilityLabel={accessibilityLabels[key] ?? key}
              onPress={() => onKey(key)}
              style={({ pressed }) => [styles.key, pressed && styles.pressed]}>
              {key === 'delete' ? (
                <Icon name="Delete" size={theme.font.sizeLg} color={theme.colors.text} />
              ) : (
                <Text style={styles.label}>{key === 'separator' ? separator : key}</Text>
              )}
            </Pressable>
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  keypad: {
    direction: 'ltr',
    gap: theme.space(1.5),
  },
  row: {
    flexDirection: 'row',
    gap: theme.space(1.5),
  },
  key: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  label: {
    fontSize: theme.font.sizeLg,
    color: theme.colors.text,
  },
  pressed: {
    opacity: 0.6,
  },
}));
