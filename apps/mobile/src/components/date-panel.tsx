import type { LocalDate } from '@split-pay/shared';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useUnistyles } from 'react-native-unistyles';
import { useLocale } from '@/i18n/locale-provider';
import { localDateOf, pickerDateOf } from './date-field-value';
import { FormPanel } from './form-panel';

export interface DatePanelProps {
  title: string;
  value: LocalDate;
  onChange: (date: LocalDate) => void;
  onClose: () => void;
}

/**
 * Picks a day with the platform's own picker (ADR-0034) from a row of a form
 * sheet; mounted = open. iOS: the system's inline calendar in a `FormPanel`;
 * picking a day closes it. Android and web have their own files.
 */
export function DatePanel({ title, value, onChange, onClose }: DatePanelProps) {
  const { theme } = useUnistyles();
  const { locale } = useLocale();
  return (
    <FormPanel title={title} onClose={onClose}>
      <DateTimePicker
        mode="date"
        display="inline"
        value={pickerDateOf(value)}
        locale={locale}
        accentColor={theme.colors.primary}
        themeVariant={theme.scheme}
        accessibilityLabel={title}
        onValueChange={(_event, date) => {
          onChange(localDateOf(date));
          onClose();
        }}
      />
    </FormPanel>
  );
}
