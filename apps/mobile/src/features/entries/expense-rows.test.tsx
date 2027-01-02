import { I18nProvider } from '@lingui/react';
import type { Member } from '@split-pay/shared';
import type { ReactElement } from 'react';
import { describe, expect, it, vi } from 'vitest';
import type { Named } from '@/features/groups/member-name';
import { createFormatters } from '@/i18n/formatters';
import { i18n } from '@/i18n/i18n';
import { render, theme } from '@/test/native-stub';
import { initialPayersForm, initialSplitForm, type PayersForm, type SplitForm } from './split-form';

vi.mock('react-native', async () => (await import('@/test/native-stub')).reactNative);
vi.mock('react-native-unistyles', async () => (await import('@/test/native-stub')).unistyles);
vi.mock('@/components/icon', async () => (await import('@/test/native-stub')).icon);
vi.mock('@/i18n/use-formatters', () => ({ useFormatters: () => createFormatters('pl') }));

const { PayersRow, SplitRow } = await import('./expense-rows');

const members = [
  { id: 'ania', displayName: 'Ania' },
  { id: 'bartek', displayName: 'Bartek' },
  { id: 'celina', displayName: 'Celina' },
] as Named<Member>[];
const context = { members, myMemberId: 'ania', amount: 9_000, digits: 2, currency: 'PLN' };
const nothing = () => {};

const renderRow = (row: ReactElement) => {
  i18n.activate('pl');
  return render(<I18nProvider i18n={i18n}>{row}</I18nProvider>).replaceAll('\u00a0', ' ');
};
const textOf = (html: string) => html.replace(/<[^>]+>/g, '|').split('|').filter(Boolean);
const saysProblem = (html: string) => html.includes(`color:${theme.colors.negative}`);

describe('PayersRow', () => {
  const row = (payers: Partial<PayersForm>, payerMemberId = 'ania', error: string | null = null) =>
    renderRow(
      <PayersRow
        {...context}
        payerMemberId={payerMemberId}
        payers={{ ...initialPayersForm, ...payers }}
        income={false}
        error={error}
        onPress={nothing}
      />,
    );

  it('names the single payer', () => {
    expect(textOf(row({}))).toEqual(['Kto zapłacił', 'Ty']);
    expect(textOf(row({}, 'bartek'))).toEqual(['Kto zapłacił', 'Bartek']);
  });

  it('asks to choose when nobody is picked, and shows why saving failed', () => {
    const html = row({}, '', 'Wybierz, kto zapłacił.');
    expect(textOf(html)).toEqual(['Kto zapłacił', 'Wybierz, kto zapłacił.', 'Wybierz']);
    expect(saysProblem(html)).toBe(true);
  });

  it('names several payers once their amounts add up', () => {
    const html = row({ multiple: true, amounts: { ania: '40', bartek: '50' } });
    expect(textOf(html)).toEqual(['Kto zapłacił', 'Ty, Bartek', 'Kilka osób']);
    expect(saysProblem(html)).toBe(false);
  });

  it('says how much is missing from or over the amount', () => {
    expect(textOf(row({ multiple: true, amounts: { ania: '40' } }))).toContain('Brakuje 50,00 zł');
    const over = row({ multiple: true, amounts: { ania: '100' } });
    expect(textOf(over)).toContain('Za dużo o 10,00 zł');
    expect(saysProblem(over)).toBe(true);
  });
});

describe('SplitRow', () => {
  const row = (split: Partial<SplitForm>, overrides: { amount?: number | null; participantIds?: string[] } = {}) =>
    renderRow(
      <SplitRow
        {...context}
        {...(overrides.amount === undefined ? {} : { amount: overrides.amount })}
        split={{ ...initialSplitForm, ...split }}
        participantIds={overrides.participantIds ?? []}
        onPress={nothing}
      />,
    );

  it('reads the mode, the number of people and my share', () => {
    expect(textOf(row({}))).toEqual(['Podział', '3 osoby · Twój udział 30,00 zł', 'Po równo']);
  });

  it('leaves my share out when I take no part', () => {
    expect(textOf(row({}, { participantIds: ['bartek', 'celina'] }))).toEqual(['Podział', '2 osoby', 'Po równo']);
  });

  it('says what does not add up without opening the panel', () => {
    const html = row({ mode: 'exact', exact: { ania: '20', bartek: '30' } });
    expect(textOf(html)).toEqual(['Podział', 'Brakuje 40,00 zł', 'Dokładne kwoty']);
    expect(saysProblem(html)).toBe(true);
  });

  it('claims nothing before the amount is typed', () => {
    expect(textOf(row({}, { amount: null }))).toEqual(['Podział', 'Po równo']);
  });
});
