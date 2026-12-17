import { useLingui } from '@lingui/react/macro';
import type { LocalDate } from '@split-pay/shared';
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { useFormatters } from '@/i18n/use-formatters';

/** A day picked with the platform's own date picker (ADR-0032); `value` stays a `LocalDate`. */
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
  return value === null ? { text: t`Wybierz datę`, picked: false } : { text: format.dateWithWeekday(value), picked: true };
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
