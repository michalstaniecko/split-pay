import { DateField } from './date-field';
import type { DatePanelProps } from './date-panel';
import { FormPanel } from './form-panel';

/** Web: the browser's own date input in a `FormPanel`. */
export function DatePanel({ title, value, onChange, onClose }: DatePanelProps) {
  return (
    <FormPanel title={title} onClose={onClose}>
      <DateField label={title} value={value} opensOn={value} onChange={onChange} />
    </FormPanel>
  );
}
