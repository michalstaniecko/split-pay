import { I18nProvider } from '@lingui/react';
import type { Member } from '@split-pay/shared';
import { describe, expect, it, vi } from 'vitest';
import type { Named } from '@/features/groups/member-name';
import { createFormatters } from '@/i18n/formatters';
import { i18n } from '@/i18n/i18n';
import { render } from '@/test/native-stub';
import { memberMarks } from './member-marks';
import type { ReceiptItem, ReceiptSplit } from './receipt-split';

vi.mock('react-native', async () => (await import('@/test/native-stub')).reactNative);
vi.mock('react-native-unistyles', async () => (await import('@/test/native-stub')).unistyles);
vi.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ bottom: 0 }) }));
vi.mock('@/i18n/use-formatters', () => ({ useFormatters: () => createFormatters('pl') }));

const { SplitPanel } = await import('./split-panel');

const members = [
  { id: 'ania', displayName: 'Ania' },
  { id: 'bartek', displayName: 'Bartek' },
] as Named<Member>[];

const item = (change: Partial<ReceiptItem> = {}): ReceiptItem => ({
  id: 'wine',
  source: 'read',
  name: 'wino',
  amount: 4_000,
  discount: 0,
  unsure: false,
  place: null,
  assignment: { kind: 'even', memberIds: ['bartek'] },
  ...change,
});

function renderPanel(change: Partial<ReceiptSplit>, payer: { id: string | null; isMe: boolean } = { id: 'ania', isMe: true }) {
  i18n.activate('pl');
  const split: ReceiptSplit = {
    currency: 'PLN',
    total: 4_000,
    printedTotal: 4_000,
    items: [item()],
    unassigned: 'sharedEvenly',
    sharedBy: ['ania', 'bartek'],
    ...change,
  };
  const nothing = () => {};
  const html = render(
    <I18nProvider i18n={i18n}>
      <SplitPanel
        split={split}
        members={members}
        marks={memberMarks(members)}
        nameOf={(id) => members.find((m) => m.id === id)!.displayName}
        activeMemberId="bartek"
        lastItem={undefined}
        payerMemberId={payer.id}
        paidByMe={payer.isMe}
        unplaced={0}
        onPickMember={nothing}
        onEditItem={nothing}
        onEditTotal={nothing}
        onChangeUnassigned={nothing}
        onDone={nothing}
      />
    </I18nProvider>,
  );
  return html.replaceAll('<!-- -->', '').replaceAll('\u00a0', ' ');
}

describe('SplitPanel', () => {
  it('asks to check the amounts even when the reading adds up', () => {
    const html = renderPanel({});
    expect(html).toContain('odczyt może się mylić');
    expect(html).not.toContain('Nieprzypisane');
  });

  it('says what happens with the unassigned part', () => {
    const typed = [item({ source: 'typed' })];
    expect(renderPanel({ items: typed, total: 10_000 })).toContain('po 30,00 zł na osobę');
    expect(renderPanel({ items: typed, total: 10_000, unassigned: 'payer' })).toContain('Twój koszt');
    expect(renderPanel({ items: typed, total: 10_000 }, { id: 'ania', isMe: false })).toContain('Pokrywa Ania');
  });

  it('cannot leave the unassigned part to one payer when several paid', () => {
    expect(renderPanel({ total: 10_000 }, { id: null, isMe: false })).not.toContain('Podziel po równo');
  });

  it('shows a reading that misses the total, with the unsure line to check', () => {
    expect(renderPanel({ total: 5_000, items: [item({ unsure: true })] })).toContain('Sprawdź');
    expect(renderPanel({ total: 5_000 })).toContain('Zmień sumę');
  });

  it('asks for a missing total and refuses amounts above it', () => {
    expect(renderPanel({ total: null })).toContain('Wpisz sumę');
    expect(renderPanel({ total: 3_000 })).toContain('Kwoty przekraczają sumę paragonu o 10,00 zł.');
  });
});
