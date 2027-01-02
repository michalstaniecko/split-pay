import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { useEffect, useEffectEvent } from 'react';
import { localDateOf, pickerDateOf } from './date-field-value';
import type { DatePanelProps } from './date-panel';

/** Android: the system date dialog, opened on mount; it covers the form itself, so nothing is rendered. */
export function DatePanel({ value, onChange, onClose }: DatePanelProps) {
  const open = useEffectEvent(() =>
    DateTimePickerAndroid.open({
      mode: 'date',
      value: pickerDateOf(value),
      onValueChange: (_event, date) => {
        onChange(localDateOf(date));
        onClose();
      },
      onDismiss: onClose,
    }),
  );
  useEffect(() => {
    open();
  }, []);
  return null;
}
