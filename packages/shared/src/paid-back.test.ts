import { describe, expect, it } from 'vitest';
import { computeBalances, dailyStats, pairwiseTransfers } from './ledger';
import { linkedExpenseOf, linkFits, openShares, paidBackStatus } from './paid-back';
import { ANIA, BARTEK, KASIA, TOMEK, expense, income, settlement, uuid } from './test-fixtures';

/** Pizza 100,00 zł paid by Ania, split equally between Ania, Tomek, Bartek and Kasia: 25,00 zł each. */
const PIZZA = uuid(500);
const pizza = expense({
  id: PIZZA,
  title: 'Pizza',
  amount: 10_000,
  payers: [{ memberId: ANIA, amount: 10_000 }],
  split: { mode: 'equal', memberIds: [ANIA, TOMEK, BARTEK, KASIA] },
});
const paidBack = (n: number, from: string, amount: number, fields: Parameters<typeof settlement>[0] extends infer F ? Partial<F> : never = {}) =>
  settlement({ id: uuid(600 + n), from, to: ANIA, amount, expenseId: PIZZA, ...fields });

const statusOf = (memberId: string, entries: Parameters<typeof paidBackStatus>[1], exp = pizza) =>
  paidBackStatus(exp, entries, 'PLN').find((p) => p.memberId === memberId);

describe('paidBackStatus', () => {
  it('marks a participant who paid back their whole share as paid back', () => {
    expect(statusOf(TOMEK, [pizza, paidBack(1, TOMEK, 2_500)])).toEqual({
      memberId: TOMEK,
      status: 'paid',
      share: 2_500,
      returned: 2_500,
      remaining: 0,
      overpaid: 0,
    });
  });

  it('marks a participant who paid back part of their share, with what is left', () => {
    expect(statusOf(TOMEK, [pizza, paidBack(1, TOMEK, 1_000), paidBack(2, TOMEK, 500)])).toMatchObject({
      status: 'partly',
      returned: 1_500,
      remaining: 1_000,
    });
  });

  it('marks a participant with no linked settlement as owing', () => {
    expect(statusOf(TOMEK, [pizza, settlement({ from: TOMEK, to: ANIA, amount: 2_500 })])).toMatchObject({
      status: 'owes',
      returned: 0,
      remaining: 2_500,
    });
  });

  it('still marks paying back more than the share as paid back, with the overpayment', () => {
    expect(statusOf(TOMEK, [pizza, paidBack(1, TOMEK, 3_000)])).toMatchObject({
      status: 'paid',
      remaining: 0,
      overpaid: 500,
    });
  });

  it('gives payers no status', () => {
    expect(statusOf(ANIA, [pizza])).toBeUndefined();
    expect(paidBackStatus(pizza, [pizza], 'PLN').map((p) => p.memberId).sort()).toEqual([TOMEK, BARTEK, KASIA].sort());
  });

  it('ignores deleted settlements', () => {
    const deleted = paidBack(1, TOMEK, 2_500, { deletedAt: '2026-07-15T10:00:00Z' });
    expect(statusOf(TOMEK, [pizza, deleted])).toMatchObject({ status: 'owes', returned: 0 });
  });

  it('counts every linked settlement of the participant, whoever received it', () => {
    // Groceries 150,00 zł paid by Ania (90) and Bartek (60): 50,00 zł each for Tomek, Ania, Bartek.
    const groceries = expense({
      id: PIZZA,
      amount: 15_000,
      payers: [
        { memberId: ANIA, amount: 9_000 },
        { memberId: BARTEK, amount: 6_000 },
      ],
      split: { mode: 'equal', memberIds: [ANIA, BARTEK, TOMEK] },
    });
    const toAnia = paidBack(1, TOMEK, 3_000);
    const toBartek = paidBack(2, TOMEK, 2_000, { to: BARTEK });
    expect(statusOf(TOMEK, [groceries, toAnia, toBartek], groceries)).toMatchObject({ status: 'paid', returned: 5_000 });
    // Kasia is no longer a payer (the payer was corrected afterwards): still counts.
    const toKasia = paidBack(3, TOMEK, 5_000, { to: KASIA });
    expect(statusOf(TOMEK, [groceries, toKasia], groceries)).toMatchObject({ status: 'paid' });
  });

  it('follows edits of the expense', () => {
    const settled = paidBack(1, TOMEK, 2_500);
    const pricier = { ...pizza, amount: 12_000, payers: [{ memberId: ANIA, amount: 12_000 }], version: 2 };
    expect(statusOf(TOMEK, [pricier, settled], pricier)).toMatchObject({ status: 'partly', remaining: 500 });
    const cheaper = { ...pizza, amount: 8_000, payers: [{ memberId: ANIA, amount: 8_000 }], version: 2 };
    expect(statusOf(TOMEK, [cheaper, settled], cheaper)).toMatchObject({ status: 'paid', overpaid: 500 });
  });

  it('keeps a participant removed from the split who paid back, as paid back with it all overpaid', () => {
    const withoutTomek = { ...pizza, split: { mode: 'equal' as const, memberIds: [ANIA, BARTEK, KASIA] } };
    expect(statusOf(TOMEK, [withoutTomek, paidBack(1, TOMEK, 2_500)], withoutTomek)).toEqual({
      memberId: TOMEK,
      status: 'paid',
      share: 0,
      returned: 2_500,
      remaining: 0,
      overpaid: 2_500,
    });
    expect(statusOf(TOMEK, [withoutTomek], withoutTomek)).toBeUndefined();
  });

  it('still reports the status of a deleted expense (restoring it restores the link)', () => {
    const deleted = { ...pizza, deletedAt: '2026-07-15T10:00:00Z' };
    expect(statusOf(TOMEK, [deleted, paidBack(1, TOMEK, 2_500)], deleted)).toMatchObject({ status: 'paid' });
  });

  it('compares in the base currency, with each entry’s frozen rate', () => {
    // 40,00 EUR at 4.3 → 172,00 zł, 43,00 zł each.
    const dinner = expense({
      id: PIZZA,
      amount: 4_000,
      currency: 'EUR',
      rateToBase: '4.3',
      payers: [{ memberId: ANIA, amount: 4_000 }],
      split: { mode: 'equal', memberIds: [ANIA, TOMEK, BARTEK, KASIA] },
    });
    const inEuro = paidBack(1, TOMEK, 500, { currency: 'EUR', rateToBase: '4.4' }); // 22,00 zł
    expect(statusOf(TOMEK, [dinner, inEuro, paidBack(2, TOMEK, 2_100)], dinner)).toMatchObject({
      status: 'paid',
      share: 4_300,
      returned: 4_300,
    });
  });
});

describe('linkedExpenseOf', () => {
  it('finds the live expense a settlement pays back, or says it was deleted', () => {
    const linked = paidBack(1, TOMEK, 2_500);
    expect(linkedExpenseOf(linked, [pizza, linked])).toBe(pizza);
    expect(linkedExpenseOf(linked, [{ ...pizza, deletedAt: '2026-07-15T10:00:00Z' }, linked])).toBe('deleted');
    // Lists of live entries leave a deleted expense out altogether.
    expect(linkedExpenseOf(linked, [linked])).toBe('deleted');
    expect(linkedExpenseOf({ ...linked, expenseId: null }, [pizza])).toBeNull();
  });
});

describe('linkFits', () => {
  it('keeps a link while the sender is not a payer and the recipient is one', () => {
    expect(linkFits(pizza, { from: TOMEK, to: ANIA })).toBe(true);
    expect(linkFits(pizza, { from: TOMEK, to: BARTEK })).toBe(false);
    expect(linkFits(pizza, { from: ANIA, to: TOMEK })).toBe(false);
    expect(linkFits(pizza, { from: null, to: ANIA })).toBe(true);
    expect(linkFits(pizza, {})).toBe(true);
  });
});

describe('a linked settlement in the money math', () => {
  const plain = settlement({ from: TOMEK, to: ANIA, amount: 2_500 });
  const linked = { ...plain, expenseId: PIZZA };

  it('moves balances, transfers and daily stats exactly like a plain settlement', () => {
    expect(computeBalances([pizza, linked], 'PLN')).toEqual(computeBalances([pizza, plain], 'PLN'));
    expect(pairwiseTransfers([pizza, linked], 'PLN')).toEqual(pairwiseTransfers([pizza, plain], 'PLN'));
    expect(dailyStats([pizza, linked], 'PLN')).toEqual(dailyStats([pizza, plain], 'PLN'));
  });

  it('stays in the balances after its expense is deleted', () => {
    const deleted = { ...pizza, deletedAt: '2026-07-15T10:00:00Z' };
    expect(computeBalances([deleted, linked], 'PLN')).toEqual(computeBalances([deleted, plain], 'PLN'));
    expect(computeBalances([deleted, linked], 'PLN').get(TOMEK)).toBe(2_500);
  });
});

describe('openShares', () => {
  // Older: Pizza (10 July). Newer: Groceries (12 July) paid by Ania and Bartek.
  const GROCERIES = uuid(501);
  const groceries = expense({
    id: GROCERIES,
    title: 'Groceries',
    date: '2026-07-12',
    amount: 15_000,
    payers: [
      { memberId: BARTEK, amount: 6_000 },
      { memberId: ANIA, amount: 9_000 },
    ],
    split: { mode: 'equal', memberIds: [ANIA, BARTEK, TOMEK] },
  });
  const entries = [pizza, groceries];
  const summary = (xs: ReturnType<typeof openShares>) => xs.map((x) => [x.expense.title, x.memberId, x.to, x.remaining]);

  it('lists what each participant still owes the payers, newest expense first', () => {
    expect(summary(openShares(entries, 'PLN', { from: TOMEK }))).toEqual([
      ['Groceries', TOMEK, ANIA, 5_000],
      ['Pizza', TOMEK, ANIA, 2_500],
    ]);
  });

  it('leaves out shares already paid back and keeps partly paid ones with what is left', () => {
    const list = openShares([...entries, paidBack(1, TOMEK, 2_500), paidBack(2, KASIA, 1_000)], 'PLN', {});
    expect(summary(list).filter(([title]) => title === 'Pizza')).toEqual([
      ['Pizza', BARTEK, ANIA, 2_500],
      ['Pizza', KASIA, ANIA, 1_500],
    ]);
  });

  it('filters by the recipient: only expenses they paid, with them as the recipient', () => {
    expect(summary(openShares(entries, 'PLN', { to: BARTEK }))).toEqual([['Groceries', TOMEK, BARTEK, 5_000]]);
    expect(summary(openShares(entries, 'PLN', { from: KASIA, to: BARTEK }))).toEqual([]);
  });

  it('suggests the largest payer as the recipient when none is chosen', () => {
    expect(openShares(entries, 'PLN', { from: TOMEK })[0]).toMatchObject({ expense: { id: GROCERIES }, to: ANIA });
  });

  it('lists nothing a payer owes and nothing from deleted expenses or incomes', () => {
    expect(openShares(entries, 'PLN', { from: ANIA })).toEqual([]);
    const deleted = { ...groceries, deletedAt: '2026-07-15T10:00:00Z' };
    const refund = income({
      amount: 3_000,
      recipients: [{ memberId: ANIA, amount: 3_000 }],
      split: { mode: 'equal', memberIds: [ANIA, TOMEK] },
    });
    expect(summary(openShares([pizza, deleted, refund], 'PLN', { from: TOMEK }))).toEqual([['Pizza', TOMEK, ANIA, 2_500]]);
  });
});
