import { I18nProvider } from '@lingui/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { i18n } from '../i18n/i18n';
import { render } from '../test/native-stub';
import type { DateFieldProps } from './date-field-shell';

type PressableProps = { children?: ReactNode; accessibilityLabel?: string; onPress?: () => void; style?: unknown };
const pressables: PressableProps[] = [];
const pickers: Record<string, unknown>[] = [];

// Server rendering can't press the field, so a test opens the calendar by seeding the field's one piece of state.
let startOpen = false;
vi.mock('react', async (importOriginal) => {
  const react = await importOriginal<typeof import('react')>();
  return { ...react, useState: <T,>(initial: T) => react.useState(startOpen ? (true as T) : initial) };
});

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

// Fresh light: primary #7C3AED, border #E7E1F7.
describe('DateField on iOS', () => {
  beforeEach(() => {
    pressables.length = 0;
    pickers.length = 0;
    startOpen = false;
  });

  it('shows a "Wybierz datę" button and no calendar before a day is picked', () => {
    expect(renderField()).toContain('Wybierz datę');
    expect(pickers).toHaveLength(0);
    expect(pressables[0]!.accessibilityLabel).toBe('Data: Wybierz datę');
  });

  it('picks the opening day when an empty field is opened', () => {
    const onChange = vi.fn();
    renderField({ onChange });
    pressables[0]!.onPress!();
    expect(onChange).toHaveBeenCalledWith('2026-07-01');
  });

  it('shows the picked day once, with its weekday, while the calendar is closed', () => {
    const html = renderField({ value: '2026-12-17' });
    expect(html.match(/>czw\., 17 gru 2026</g)).toHaveLength(1);
    expect(pickers).toHaveLength(0);
    expect(pressables[0]!.accessibilityLabel).toBe('Data: czw., 17 gru 2026');
  });

  it('keeps the day when a picked field is opened', () => {
    const onChange = vi.fn();
    renderField({ value: '2026-12-17', onChange });
    pressables[0]!.onPress!();
    expect(onChange).not.toHaveBeenCalled();
  });

  it('opens the inline system calendar below the field, marked with the primary colour', () => {
    startOpen = true;
    const html = renderField({ value: '2026-12-17', minimumDate: '2026-12-01' });
    expect(html).toMatch(/border-color:#7C3AED/);
    expect(pickers[0]).toMatchObject({
      mode: 'date',
      display: 'inline',
      locale: 'pl',
      accentColor: '#7C3AED',
      themeVariant: 'light',
      accessibilityLabel: 'Data',
    });
    expect(noonOf(pickers[0]!.value)).toEqual([2026, 12, 17, 12]);
    expect(noonOf(pickers[0]!.minimumDate)).toEqual([2026, 12, 1, 12]);
  });

  it('reports the day picked in the calendar as a local date', () => {
    startOpen = true;
    const onChange = vi.fn();
    renderField({ value: '2026-12-17', onChange });
    (pickers[0]!.onValueChange as (event: unknown, date: Date) => void)({}, new Date(2026, 11, 31, 23, 30));
    expect(onChange).toHaveBeenCalledWith('2026-12-31');
  });
});
