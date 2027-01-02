import { I18nProvider } from '@lingui/react';
import type { Member } from '@split-pay/shared';
import { describe, expect, it, vi } from 'vitest';
import type { Named } from '@/features/groups/member-name';
import { createFormatters } from '@/i18n/formatters';
import { i18n } from '@/i18n/i18n';
import { render } from '@/test/native-stub';
import { initialSplitForm, type SplitForm } from './split-form';

vi.mock('react-native', async () => (await import('@/test/native-stub')).reactNative);
vi.mock('react-native-unistyles', async () => (await import('@/test/native-stub')).unistyles);
vi.mock('@/components/icon', async () => (await import('@/test/native-stub')).icon);
vi.mock('@/components/text-input', () => ({
  TextInput: ({ value, accessibilityLabel }: { value: string; accessibilityLabel: string }) => (
    <input aria-label={accessibilityLabel} defaultValue={value} />
  ),
}));
vi.mock('@/i18n/use-formatters', () => ({ useFormatters: () => createFormatters('pl') }));

const { SplitPicker } = await import('./split-pickers');

const members = [
  { id: 'ania', displayName: 'Ania' },
  { id: 'bartek', displayName: 'Bartek' },
  { id: 'celina', displayName: 'Celina' },
] as Named<Member>[];

function renderPicker(split: Partial<SplitForm>, participantIds: string[] = []) {
  i18n.activate('pl');
  const html = render(
    <I18nProvider i18n={i18n}>
      <SplitPicker
        members={members}
        myMemberId="ania"
        split={{ ...initialSplitForm, ...split }}
        participantIds={participantIds}
        amount={9_000}
        digits={2}
        currency="PLN"
        showErrors={false}
        onChange={() => {}}
        onChangeParticipants={() => {}}
      />
    </I18nProvider>,
  );
  return html.replaceAll('\u00a0', ' ');
}
const textOf = (html: string) => html.replace(/<[^>]+>/g, '|').split('|').filter(Boolean);
const MODES = ['Po równo', 'Dokładne kwoty', 'Udziały', 'Wspólne + osobiste'];

describe('SplitPicker', () => {
  it('equal: lists every member once, with a share only for those who take part', () => {
    expect(textOf(renderPicker({}, ['ania', 'bartek']))).toEqual([
      ...MODES,
      'Ty',
      '45,00 zł',
      'Bartek',
      '45,00 zł',
      'Celina',
      '–',
    ]);
  });

  it('exact: takes an amount per member and says what is missing', () => {
    const html = renderPicker({ mode: 'exact', exact: { ania: '20' } });
    expect(html).toContain('aria-label="Bartek, PLN"');
    expect(textOf(html).at(-1)).toBe('Kwoty sumują się do 20,00 zł z 90,00 zł — brakuje 70,00 zł.');
  });

  it('common + personal: one line per member with the checkbox, the personal item and the resulting share', () => {
    const html = renderPicker({ mode: 'commonPlusPersonal', personal: { bartek: '30' } });
    expect(html.match(/role="checkbox"/g)).toHaveLength(3);
    expect(textOf(html).filter((text) => text.endsWith(' zł'))).toEqual(['20,00 zł', '50,00 zł', '20,00 zł']);
  });
});
