import { useLingui } from '@lingui/react/macro';
import type { LocalDate } from '@split-pay/shared';
import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { Icon } from '@/components/icon';
import { useFormatters } from '@/i18n/use-formatters';

/** A day picked with the platform's own date picker (ADR-0034); `value` stays a `LocalDate`. */
export interface DateFieldProps {
  label: string;
  /** `null` until a day is picked: the field shows "Wybierz datę". */
  value: LocalDate | null;
  onChange: (date: LocalDate) => void;
  /** The day the picker shows while `value` is `null`. */
  opensOn: LocalDate;
  minimumDate?: LocalDate;
  invalid?: boolean;
}

/** The picked day with its weekday ("czw., 17 gru 2026"), or the placeholder before one is picked. */
export function useDateFieldText(value: LocalDate | null): { text: string; picked: boolean } {
  const { t } = useLingui();
  const format = useFormatters();
  if (value === null) return { text: t`Wybierz datę`, picked: false };
  return { text: format.dateWithWeekday(value), picked: true };
}

/** The field's label above its platform control. */
export function DateFieldShell({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={dateFieldStyles.field}>
      <Text style={dateFieldStyles.label}>{label}</Text>
      {children}
    </View>
  );
}

/** The field's control as a button: the day (or the muted placeholder) and a calendar icon. */
export function DateFieldButton({
  label,
  value,
  invalid,
  expanded,
  accessibilityHint,
  onPress,
}: {
  label: string;
  value: LocalDate | null;
  invalid: boolean;
  /** Set where the button opens a calendar in place (iOS), so its open state is shown and announced. */
  expanded?: boolean;
  accessibilityHint?: string;
  onPress: () => void;
}) {
  const { theme } = useUnistyles();
  const { text, picked } = useDateFieldText(value);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${text}`}
      accessibilityHint={accessibilityHint}
      accessibilityState={expanded === undefined ? undefined : { expanded }}
      onPress={onPress}
      style={({ pressed }) => [
        dateFieldStyles.control,
        expanded && dateFieldStyles.controlExpanded,
        invalid && dateFieldStyles.controlInvalid,
        pressed && dateFieldStyles.pressed,
      ]}>
      <Text style={[dateFieldStyles.value, !picked && dateFieldStyles.placeholder]}>{text}</Text>
      <Icon name="Calendar" size={theme.font.sizeMd} color={theme.colors.textMuted} />
    </Pressable>
  );
}

export const dateFieldStyles = StyleSheet.create((theme) => ({
  field: {
    gap: theme.space(2),
  },
  label: {
    fontSize: theme.font.sizeSm,
    color: theme.colors.textMuted,
  },
  control: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space(2),
    paddingHorizontal: theme.space(3),
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  controlExpanded: {
    borderColor: theme.colors.primary,
  },
  calendar: {
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
    overflow: 'hidden',
  },
  controlInvalid: {
    borderColor: theme.colors.negative,
  },
  pressed: {
    opacity: 0.7,
  },
  value: {
    flex: 1,
    fontSize: theme.font.sizeMd,
    color: theme.colors.text,
    textAlign: 'auto',
  },
  placeholder: {
    color: theme.colors.textMuted,
  },
}));
