import { useLingui } from '@lingui/react/macro';
import DateTimePicker from '@react-native-community/datetimepicker';
import { type ComponentRef, useRef, useState } from 'react';
import { View } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';
import { useLocale } from '@/i18n/locale-provider';
import { useRevealInForm } from './form-scroll-reveal';
import { DateFieldButton, DateFieldShell, type DateFieldProps, dateFieldStyles as styles } from './date-field-shell';
import { localDateOf, pickerDateOf } from './date-field-value';

/**
 * iOS (Android and web have their own files): the field opens the system's
 * inline calendar right below it, as Calendar and Reminders do; picking a day
 * closes it. Opening an empty field picks `opensOn` first, because the
 * calendar reports no change when the day it already shows is chosen again.
 * The opened calendar scrolls the form so it is fully visible.
 */
export function DateField({ label, value, onChange, opensOn, minimumDate, invalid = false }: DateFieldProps) {
  const { t } = useLingui();
  const { theme } = useUnistyles();
  const { locale } = useLocale();
  const [open, setOpen] = useState(false);
  const calendar = useRef<ComponentRef<typeof View>>(null);
  const revealInForm = useRevealInForm();

  const toggle = () => {
    if (value === null) onChange(opensOn);
    setOpen((current) => !current);
  };

  return (
    <DateFieldShell label={label}>
      <DateFieldButton
        label={label}
        value={value}
        invalid={invalid}
        expanded={open}
        accessibilityHint={value === null ? t`Ustawia datę, którą potem możesz zmienić.` : undefined}
        onPress={toggle}
      />
      {open ? (
        <View
          ref={calendar}
          style={styles.calendar}
          onLayout={() => {
            if (calendar.current) revealInForm(calendar.current);
          }}>
          <DateTimePicker
            mode="date"
            display="inline"
            value={pickerDateOf(value ?? opensOn)}
            minimumDate={minimumDate === undefined ? undefined : pickerDateOf(minimumDate)}
            locale={locale}
            accentColor={theme.colors.primary}
            themeVariant={theme.scheme}
            accessibilityLabel={label}
            onValueChange={(_event, date) => {
              onChange(localDateOf(date));
              setOpen(false);
            }}
          />
        </View>
      ) : null}
    </DateFieldShell>
  );
}
