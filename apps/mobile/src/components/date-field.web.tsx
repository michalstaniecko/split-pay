import { useUnistyles } from 'react-native-unistyles';
import { DateFieldShell, type DateFieldProps } from './date-field-shell';

/**
 * Web: the browser's own date input. Styled from the theme inline, because
 * Unistyles stylesheets apply to React Native views, not DOM elements.
 */
export function DateField({ label, value, onChange, minimumDate, invalid = false }: DateFieldProps) {
  const { theme } = useUnistyles();
  return (
    <DateFieldShell label={label}>
      <input
        type="date"
        aria-label={label}
        aria-invalid={invalid}
        value={value ?? ''}
        min={minimumDate}
        onChange={(event) => {
          if (event.target.value !== '') onChange(event.target.value);
        }}
        style={{
          minHeight: 48,
          paddingInline: theme.space(3),
          borderRadius: theme.radius.md,
          borderWidth: 1,
          borderStyle: 'solid',
          borderColor: invalid ? theme.colors.negative : theme.colors.border,
          backgroundColor: theme.colors.surface,
          color: theme.colors.text,
          colorScheme: theme.scheme,
          fontSize: theme.font.sizeMd,
          fontFamily: 'inherit',
        }}
      />
    </DateFieldShell>
  );
}
