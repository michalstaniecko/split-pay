import type { Member, ReceiptLine, ReceiptReading } from '@split-pay/shared';
import { describe, expect, it } from 'vitest';
import { expenseFormFromComposer, parseExpenseForm } from '../entries/expense-draft';
import {
  canApply,
  itemShares,
  memberTotals,
  readingMismatch,
  type ReceiptItem,
  type ReceiptSplit,
  receiptSplitFromForm,
  suggestedAmount,
  suggestedTotals,
  unassignedAmount,
  withItem,
  withoutItem,
  withReading,
  withReceiptSplit,
  withToggledMember,
} from './receipt-split';

const [ania, bartek, celina] = [1, 2, 3].map((n) => `00000000-0000-4000-8000-00000000000${n}`) as [string, string, string];

const members = [ania, bartek, celina].map((id): Member => ({ id, displayName: id, userId: null, attendance: null }) as Member);
const group = { id: '00000000-0000-4000-8000-0000000000aa', startDate: null, endDate: null, baseCurrency: 'PLN' };
const formWith = (amount: string) => ({
  ...expenseFormFromComposer({ draft: { amount, title: 'Tawerna' }, group, members, myMemberId: ania, today: '2026-07-11' }),
});

const item = (id: string, amount: number, memberIds: string[] = [], change: Partial<ReceiptItem> = {}): ReceiptItem => ({
  id,
  source: 'typed',
  name: null,
  amount,
  discount: 0,
  unsure: false,
  place: { x: 0.5, y: 0.5, width: 0, height: 0 },
  assignment: { kind: 'even', memberIds },
  ...change,
});
const split = (items: ReceiptItem[], change: Partial<ReceiptSplit> = {}): ReceiptSplit => ({
  currency: 'PLN',
  total: 10_000,
  printedTotal: null,
  items,
  unassigned: 'sharedEvenly',
  sharedBy: [ania, bartek, celina],
  ...change,
});
const line = (amount: number, change: Partial<ReceiptLine> = {}): ReceiptLine => ({
  text: 'ΚΡΑΣΙ',
  translation: 'wino',
  amount,
  discount: 0,
  box: null,
  unsure: false,
  ...change,
});
const reading = (lines: ReceiptLine[], change: Partial<ReceiptReading> = {}): ReceiptReading => ({
  currency: 'PLN',
  total: 10_000,
  lines,
  ...change,
});
let lastId = 0;
const newId = () => `item-${++lastId}`;

describe('what everyone pays', () => {
  it('splits an item evenly to the last minor unit', () => {
    const shares = itemShares(item('a', 1_000, [ania, bartek, celina]));
    expect(shares.reduce((sum, share) => sum + share.amount, 0)).toBe(1_000);
  });

  it('shares the unassigned part evenly or leaves it to the payer', () => {
    const items = [item('a', 4_000, [bartek])];
    expect(unassignedAmount(split(items))).toBe(6_000);
    expect(Object.fromEntries(memberTotals(split(items), ania))).toEqual({ [ania]: 2_000, [bartek]: 6_000, [celina]: 2_000 });
    expect(Object.fromEntries(memberTotals(split(items, { unassigned: 'payer' }), ania))).toEqual({ [ania]: 6_000, [bartek]: 4_000 });
  });

  it('shows only the assigned amounts without a total or above it', () => {
    const items = [item('a', 12_000, [bartek])];
    expect(Object.fromEntries(memberTotals(split(items, { total: null }), ania))).toEqual({ [bartek]: 12_000 });
    expect(Object.fromEntries(memberTotals(split(items), ania))).toEqual({ [bartek]: 12_000 });
    expect(canApply(split(items, { total: null }))).toBe(false);
    expect(canApply(split(items))).toBe(false);
  });

  it('takes typed parts of an item and leaves the rest unassigned', () => {
    const partial = item('a', 5_600, [], { assignment: { kind: 'amounts', amounts: { [ania]: 2_000, [bartek]: 0 } } });
    expect(itemShares(partial)).toEqual([{ memberId: ania, amount: 2_000 }]);
    expect(unassignedAmount(split([partial]))).toBe(8_000);
  });
});

describe('a receipt reading', () => {
  it('fills in the items and the total', () => {
    const read = withReading(split([], { total: null }), reading([line(4_000), line(6_000, { translation: null })]), newId);
    expect(read).toMatchObject({ total: 10_000, printedTotal: 10_000 });
    expect(read.items.map((i) => i.name)).toEqual(['wino', 'ΚΡΑΣΙ']);
    expect(readingMismatch(read)).toBeNull();
  });

  it('adds the lines up when the receipt shows no total', () => {
    expect(withReading(split([], { total: null }), reading([line(4_000)], { total: null }), newId).total).toBe(4_000);
  });

  it('keeps the typed total in the same currency and offers the printed one', () => {
    const read = withReading(split([], { total: 9_000 }), reading([line(10_000)]), newId);
    expect(read.total).toBe(9_000);
    expect(readingMismatch(read)).toEqual({ itemsSum: 10_000, total: 9_000 });
    expect(suggestedTotals(read)).toEqual([10_000]);
  });

  it('takes the total from the receipt when its currency differs', () => {
    const read = withReading(split([], { total: 9_000 }), reading([line(5_000)], { currency: 'EUR', total: 5_000 }), newId);
    expect(read).toMatchObject({ currency: 'EUR', total: 5_000 });
  });

  it('suggests the missing amount for an unsure line only', () => {
    const read = withReading(split([], { total: null }), reading([line(4_080, { unsure: true }), line(6_000)]), newId);
    const [unsure, sure] = read.items;
    expect(suggestedAmount(read, unsure!)).toBe(4_000);
    expect(suggestedAmount(read, sure!)).toBeNull();
  });

  it('has no mismatch to show for amounts typed by hand', () => {
    expect(readingMismatch(split([item('a', 100, [ania])]))).toBeNull();
  });
});

describe('changing items', () => {
  it('adds, replaces and removes', () => {
    const one = withItem(split([]), item('a', 100));
    expect(withItem(one, item('a', 200)).items).toMatchObject([{ amount: 200 }]);
    expect(withoutItem(one, 'a').items).toEqual([]);
  });

  it('toggles a member', () => {
    const shared = withToggledMember(item('a', 100, [ania]), bartek);
    expect(shared.assignment).toEqual({ kind: 'even', memberIds: [ania, bartek] });
    expect(withToggledMember(shared, ania).assignment).toEqual({ kind: 'even', memberIds: [bartek] });
  });
});

describe('back in the expense form', () => {
  const saved = (next: ReceiptSplit, amount = '100') => {
    const form = withReceiptSplit(formWith(amount), next, 'PLN');
    const parsed = parseExpenseForm({ ...form, rate: form.rate || '4.3' }, { id: '00000000-0000-4000-8000-0000000000ee', group, members });
    return { form, parsed };
  };

  it('saves the amounts as common + personal items', () => {
    const { parsed } = saved(split([item('a', 4_050, [bartek]), item('b', 1_000, [bartek, celina])]));
    expect(parsed).toMatchObject({
      ok: true,
      value: {
        amount: 10_000,
        split: {
          mode: 'commonPlusPersonal',
          commonMemberIds: [ania, bartek, celina],
          personal: [
            { memberId: bartek, amount: 4_550 },
            { memberId: celina, amount: 500 },
          ],
        },
      },
    });
  });

  it('leaves the unassigned part to the payer', () => {
    const { parsed } = saved(split([item('a', 4_000, [bartek])], { unassigned: 'payer' }));
    expect(parsed).toMatchObject({ ok: true, value: { split: { commonMemberIds: [ania] } } });
  });

  it('splits equally while nothing is assigned', () => {
    expect(saved(split([item('a', 4_000)])).parsed).toMatchObject({ ok: true, value: { split: { mode: 'equal' } } });
  });

  it('switches the form to the currency of the receipt', () => {
    const { form } = saved(split([item('a', 4_000, [bartek])], { currency: 'EUR', total: 5_431 }));
    expect(form).toMatchObject({ currency: 'EUR', amount: '54.31', rate: '', split: { personal: { [bartek]: '40' } } });
  });

  it('opens again with the same items and the total changed in the form', () => {
    const first = split([item('a', 4_000, [bartek])], { unassigned: 'payer' });
    const form = withReceiptSplit(formWith('100'), first, 'PLN');
    const again = receiptSplitFromForm({ ...form, amount: '120' }, members, first);
    expect(again).toEqual({ ...first, total: 12_000 });
  });

  it('starts over when the currency has other minor units', () => {
    const first = split([item('a', 4_000, [bartek])]);
    expect(receiptSplitFromForm({ ...formWith('100'), currency: 'JPY' }, members, first)).toMatchObject({ items: [], total: 100 });
  });
});
