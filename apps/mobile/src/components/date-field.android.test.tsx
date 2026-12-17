import { I18nProvider } from '@lingui/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { i18n } from '../i18n/i18n';
import { render } from '../test/native-stub';
import type { DateFieldProps } from './date-field-shell';

type PressableProps = { children?: ReactNode; accessibilityLabel?: string; onPress?: () => void; style?: unknown };
const pressables: PressableProps[] = [];
const opened: Record<string, unknown>[] = [];

vi.mock('react-native', async () => {
  const { reactNative } = await import('../test/native-stub');
  return {
    ...reactNative,
    Pressable: (props: PressableProps) => {
      pressables.push(props);
      return reactNative.Pressable(props as Parameters<typeof reactNative.Pressable>[0]);
    },
  };
});
vi.mock('react-native-unistyles', async () => (await import('../test/native-stub')).unistyles);
vi.mock('@/components/icon', async () => (await import('../test/native-stub')).icon);
vi.mock('@/i18n/locale-provider', () => ({ useLocale: () => ({ locale: 'pl' }) }));
vi.mock('@react-native-community/datetimepicker', () => ({
  DateTimePickerAndroid: { open: (args: Record<string, unknown>) => opened.push(args) },
}));

const { DateField } = await import('./date-field.android');

function renderField(props: Partial<DateFieldProps> = {}) {
  i18n.activate('pl');
  return render(
    <I18nProvider i18n={i18n}>
      <DateField label="Od" value={null} opensOn="2026-07-01" onChange={() => undefined} {...props} />
    </I18nProvider>,
  );
}

const noonOf = (date: unknown) => {
  const d = date as Date;
  return [d.getFullYear(), d.getMonth() + 1, d.getDate(), d.getHours()];
};

// Fresh light: textMuted #6B6385.
describe('DateField on Android', () => {
  beforeEach(() => {
    pressables.length = 0;
    opened.length = 0;
  });

  it('shows a muted "Wybierz datę" placeholder before a day is picked', () => {
    const html = renderField();
    expect(html).toMatch(/<span style="[^"]*color:#6B6385[^"]*">Wybierz datę<\/span>/);
    expect(pressables[0]!.accessibilityLabel).toBe('Od: Wybierz datę');
  });

  it('shows the picked day with its weekday and announces it with the label', () => {
    expect(renderField({ value: '2026-12-17' })).toContain('czw., 17 gru 2026');
    expect(pressables[0]!.accessibilityLabel).toBe('Od: czw., 17 gru 2026');
  });

  it('opens the system dialog on the opening day before a day is picked, within the minimum', () => {
    renderField({ minimumDate: '2026-06-28' });
    pressables[0]!.onPress!();
    expect(opened[0]).toMatchObject({ mode: 'date' });
    expect(noonOf(opened[0]!.value)).toEqual([2026, 7, 1, 12]);
    expect(noonOf(opened[0]!.minimumDate)).toEqual([2026, 6, 28, 12]);
  });

  it('opens on the picked day and reports the newly picked one as a local date', () => {
    const onChange = vi.fn();
    renderField({ value: '2026-12-17', onChange });
    pressables[0]!.onPress!();
    expect(noonOf(opened[0]!.value)).toEqual([2026, 12, 17, 12]);
    expect(opened[0]!.minimumDate).toBeUndefined();
    (opened[0]!.onValueChange as (event: unknown, date: Date) => void)({}, new Date(2026, 11, 24, 0, 0));
    expect(onChange).toHaveBeenCalledWith('2026-12-24');
  });
});
