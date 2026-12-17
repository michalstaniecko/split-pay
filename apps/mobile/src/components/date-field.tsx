import { useLingui } from '@lingui/react/macro';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Pressable, Text, View } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';
import { Icon } from '@/components/icon';
import { useLocale } from '@/i18n/locale-provider';
import { DateFieldShell, type DateFieldProps, dateFieldStyles as styles, useDateFieldText } from './date-field-shell';
import { localDateOf, pickerDateOf } from './date-field-value';

/**
 * iOS (Android and web have their own files): the picked day with its weekday
 * next to the system's compact picker. Before a day is picked the field is a
 * placeholder button that picks `opensOn`: the compact picker can't be empty,
 * and it reports no change when the day it already shows is chosen again.
 */
export function DateField({ label, value, onChange, opensOn, minimumDate, invalid = false }: DateFieldProps) {
  const { t } = useLingui();
  const { theme } = useUnistyles();
  const { locale } = useLocale();
  const { text } = useDateFieldText(value);

  if (value === null) {
    return (
      <DateFieldShell label={label}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${label}: ${text}`}
          accessibilityHint={t`Ustawia datę, którą potem możesz zmienić.`}
          onPress={() => onChange(opensOn)}
          style={({ pressed }) => [styles.control, invalid && styles.controlInvalid, pressed && styles.pressed]}>
          <Text style={[styles.value, styles.placeholder]}>{text}</Text>
          <Icon name="Calendar" size={theme.font.sizeMd} color={theme.colors.textMuted} />
        </Pressable>
      </DateFieldShell>
    );
  }

  return (
    <DateFieldShell label={label}>
      <View style={[styles.control, invalid && styles.controlInvalid]}>
        <Text style={styles.value} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {text}
        </Text>
        <DateTimePicker
          mode="date"
          display="compact"
          value={pickerDateOf(value)}
          minimumDate={minimumDate === undefined ? undefined : pickerDateOf(minimumDate)}
          locale={locale}
          accentColor={theme.colors.primary}
          themeVariant={theme.scheme}
          accessibilityLabel={`${label}: ${text}`}
          onValueChange={(_event, date) => onChange(localDateOf(date))}
        />
      </View>
    </DateFieldShell>
  );
}
