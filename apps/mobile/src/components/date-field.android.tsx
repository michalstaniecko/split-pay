import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { DateFieldButton, DateFieldShell, type DateFieldProps } from './date-field-shell';
import { localDateOf, pickerDateOf } from './date-field-value';

/** Android: the field opens the system date dialog. */
export function DateField({ label, value, onChange, opensOn, minimumDate, invalid = false }: DateFieldProps) {
  const open = () =>
    DateTimePickerAndroid.open({
      mode: 'date',
      value: pickerDateOf(value ?? opensOn),
      minimumDate: minimumDate === undefined ? undefined : pickerDateOf(minimumDate),
      onValueChange: (_event, date) => onChange(localDateOf(date)),
    });

  return (
    <DateFieldShell label={label}>
      <DateFieldButton label={label} value={value} invalid={invalid} onPress={open} />
    </DateFieldShell>
  );
}
