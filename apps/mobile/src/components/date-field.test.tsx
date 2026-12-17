import { I18nProvider } from '@lingui/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { i18n } from '../i18n/i18n';
import { render } from '../test/native-stub';
import type { DateFieldProps } from './date-field-shell';

type PressableProps = { children?: ReactNode; accessibilityLabel?: string; onPress?: () => void; style?: unknown };
const pressables: PressableProps[] = [];
const pickers: Record<string, unknown>[] = [];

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
  default: (props: Record<string, unknown>) => {
    pickers.push(props);
    return <input type="date" />;
  },
}));

const { DateField } = await import('./date-field');

function renderField(props: Partial<DateFieldProps> = {}) {
  i18n.activate('pl');
  return render(
    <I18nProvider i18n={i18n}>
      <DateField label="Data" value={null} opensOn="2026-07-01" onChange={() => undefined} {...props} />
    </I18nProvider>,
  );
}

const noonOf = (date: unknown) => {
  const d = date as Date;
  return [d.getFullYear(), d.getMonth() + 1, d.getDate(), d.getHours()];
};

// Fresh light: primary #7C3AED.
describe('DateField on iOS', () => {
  beforeEach(() => {
    pressables.length = 0;
    pickers.length = 0;
  });

  it('is a "Wybierz datę" button that picks the opening day before a day is picked', () => {
    const onChange = vi.fn();
    expect(renderField({ onChange })).toContain('Wybierz datę');
    expect(pickers).toHaveLength(0);
    expect(pressables[0]!.accessibilityLabel).toBe('Data: Wybierz datę');
    pressables[0]!.onPress!();
    expect(onChange).toHaveBeenCalledWith('2026-07-01');
  });

  it('shows the picked day with its weekday next to the compact system picker', () => {
    expect(renderField({ value: '2026-12-17', minimumDate: '2026-12-01' })).toContain('czw., 17 gru 2026');
    expect(pickers[0]).toMatchObject({
      mode: 'date',
      display: 'compact',
      locale: 'pl',
      accentColor: '#7C3AED',
      themeVariant: 'light',
      accessibilityLabel: 'Data: czw., 17 gru 2026',
    });
    expect(noonOf(pickers[0]!.value)).toEqual([2026, 12, 17, 12]);
    expect(noonOf(pickers[0]!.minimumDate)).toEqual([2026, 12, 1, 12]);
  });

  it('reports the newly picked day as a local date', () => {
    const onChange = vi.fn();
    renderField({ value: '2026-12-17', onChange });
    (pickers[0]!.onValueChange as (event: unknown, date: Date) => void)({}, new Date(2026, 11, 31, 23, 30));
    expect(onChange).toHaveBeenCalledWith('2026-12-31');
  });
});
