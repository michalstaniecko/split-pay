import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Pressable, Text } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';
import { Icon } from '@/components/icon';
import { DateFieldShell, type DateFieldProps, dateFieldStyles as styles, useDateFieldText } from './date-field-shell';
import { localDateOf, pickerDateOf } from './date-field-value';

/** Android: the field opens the system date dialog. */
export function DateField({ label, value, onChange, opensOn, minimumDate, invalid = false }: DateFieldProps) {
  const { theme } = useUnistyles();
  const { text, picked } = useDateFieldText(value);
  const open = () =>
    DateTimePickerAndroid.open({
      mode: 'date',
      value: pickerDateOf(value ?? opensOn),
      minimumDate: minimumDate === undefined ? undefined : pickerDateOf(minimumDate),
      onValueChange: (_event, date) => onChange(localDateOf(date)),
    });

  return (
    <DateFieldShell label={label}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${text}`}
        onPress={open}
        style={({ pressed }) => [styles.control, invalid && styles.controlInvalid, pressed && styles.pressed]}>
        <Text style={[styles.value, !picked && styles.placeholder]}>{text}</Text>
        <Icon name="Calendar" size={theme.font.sizeMd} color={theme.colors.textMuted} />
      </Pressable>
    </DateFieldShell>
  );
}
