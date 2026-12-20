import type { ThemeColors } from '@split-pay/ui';
import { ActivityIndicator, Pressable, Text } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

/**
 * A button's role (#243): `primary` is the screen's main action, `secondary` a
 * neutral alternative, `tertiary` a way out (Cancel, Close), `destructive`
 * loses something (sign out, leave, remove, delete). Reporting is not a
 * button: it is a `ReportLink`.
 */
export type ButtonVariant = 'primary' | 'secondary' | 'tertiary' | 'destructive';

export function Button({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  loading = false,
}: {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  loading?: boolean;
}) {
  const { theme } = useUnistyles();
  const inactive = disabled || loading;
  const look = LOOKS[variant];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => [styles.button, look.container, (pressed || inactive) && styles.dimmed]}>
      {loading ? (
        <ActivityIndicator color={theme.colors[look.content]} />
      ) : (
        <Text style={[styles.label, look.label]}>{label}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create((theme) => ({
  button: {
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
    paddingHorizontal: theme.space(4),
    borderRadius: theme.radius.md,
  },
  dimmed: {
    opacity: 0.6,
  },
  label: {
    fontSize: theme.font.sizeMd,
    fontWeight: theme.font.weightBold,
  },
  primary: {
    backgroundColor: theme.colors.primary,
  },
  primaryLabel: {
    color: theme.colors.onPrimary,
  },
  secondary: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  secondaryLabel: {
    color: theme.colors.text,
  },
  tertiary: {
    backgroundColor: 'transparent',
  },
  tertiaryLabel: {
    color: theme.colors.primary,
  },
  destructive: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: theme.colors.negative,
  },
  destructiveLabel: {
    color: theme.colors.negative,
  },
}));

const LOOKS = {
  primary: { container: styles.primary, label: styles.primaryLabel, content: 'onPrimary' },
  secondary: { container: styles.secondary, label: styles.secondaryLabel, content: 'text' },
  tertiary: { container: styles.tertiary, label: styles.tertiaryLabel, content: 'primary' },
  destructive: { container: styles.destructive, label: styles.destructiveLabel, content: 'negative' },
} as const satisfies Record<ButtonVariant, { container: object; label: object; content: keyof ThemeColors }>;
