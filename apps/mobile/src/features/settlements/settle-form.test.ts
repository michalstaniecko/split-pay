import { type Expense, type Member, openShares, type Settlement, toNewEntry } from '@split-pay/shared';
import { describe, expect, it } from 'vitest';
import {
  editedSettlement,
  paidBackForm,
  parseSettleForm,
  pickOpenShare,
  settleForm,
  settleFormFromEntry,
  withMember,
} from './settle-form';

const id = (n: number) => `00000000-0000-4000-8000-${n.toString().padStart(12, '0')}`;
const ANIA = id(1);
const BARTEK = id(2);
const TOMEK = id(3);
const member = (memberId: string, displayName: string): Member => ({
  id: memberId,
  groupId: id(100),
  displayName,
  userId: null,
  attendance: null,
});
const members = [member(ANIA, 'Ania'), member(BARTEK, 'Bartek'), member(TOMEK, 'Tomek')];
const context = { id: id(50), date: '2026-07-12', currency: 'PLN', members };

/** Pizza 90,00 zł paid by Ania, split equally between Ania, Bartek and Tomek: 30,00 zł each. */
const PIZZA = id(70);
const pizza: Expense = {
  kind: 'expense',
  id: PIZZA,
  groupId: id(100),
  version: 1,
  createdBy: ANIA,
  createdByMember: ANIA,
  createdAt: '2026-07-10T10:00:00.000Z',
  updatedAt: '2026-07-10T10:00:00.000Z',
  deletedAt: null,
  date: '2026-07-10',
  amount: 9_000,
  currency: 'PLN',
  rateToBase: '1',
  title: 'Pizza',
  category: 'food',
  receiptPhotoId: null,
  payers: [{ memberId: ANIA, amount: 9_000 }],
  split: { mode: 'equal', memberIds: [ANIA, BARTEK, TOMEK] },
};

describe('settleForm', () => {
  it('prefills a suggested transfer: from me, to the recipient, its amount as typed text', () => {
    expect(settleForm({ from: BARTEK, to: ANIA, amount: 3_050, currency: 'PLN', separator: ',' })).toEqual({
      from: BARTEK,
      to: ANIA,
      amount: '30,50',
      expenseId: null,
    });
    expect(settleForm({ from: BARTEK, to: ANIA, amount: 7, currency: 'EUR', separator: '.' }).amount).toBe('0.07');
    expect(settleForm({ from: BARTEK, to: ANIA, amount: 1_500, currency: 'JPY', separator: ',' }).amount).toBe('1500');
  });

  it('starts empty for "Inna spłata" (only "from" defaults to me)', () => {
    expect(settleForm({ from: BARTEK, currency: 'PLN', separator: ',' })).toEqual({ from: BARTEK, to: '', amount: '', expenseId: null });
    expect(settleForm({ from: null, currency: 'PLN', separator: ',' })).toEqual({ from: '', to: '', amount: '', expenseId: null });
  });
});

describe('parseSettleForm', () => {
  it('builds a settlement in the group currency at rate 1', () => {
    expect(parseSettleForm({ from: BARTEK, to: ANIA, amount: '25,5', expenseId: null }, context)).toEqual({
      ok: true,
      value: {
        kind: 'settlement',
        id: id(50),
        date: '2026-07-12',
        amount: 2_550,
        currency: 'PLN',
        rateToBase: '1',
        from: BARTEK,
        to: ANIA,
        expenseId: null,
      },
    });
  });

  it('carries the expense it pays back (ADR-0025)', () => {
    const parsed = parseSettleForm({ from: BARTEK, to: ANIA, amount: '25', expenseId: PIZZA }, context);
    expect(parsed.ok && parsed.value.expenseId).toBe(PIZZA);
  });

  it('lists every invalid field', () => {
    expect(parseSettleForm({ from: '', to: id(99), amount: '0', expenseId: null }, context)).toEqual({
      ok: false,
      errors: ['from', 'to', 'amount'],
    });
  });

  it('rejects a settlement to oneself on the recipient field', () => {
    expect(parseSettleForm({ from: TOMEK, to: TOMEK, amount: '10', expenseId: null }, context)).toEqual({ ok: false, errors: ['to'] });
  });
});

describe('editing a settlement', () => {
  const settlement: Settlement = {
    kind: 'settlement',
    id: id(60),
    groupId: id(100),
    version: 1,
    createdBy: ANIA,
    createdByMember: null,
    createdAt: '2026-07-12T10:00:00.000Z',
    updatedAt: '2026-07-12T10:00:00.000Z',
    deletedAt: null,
    date: '2026-07-11',
    amount: 3_050,
    currency: 'PLN',
    rateToBase: '1',
    from: BARTEK,
    to: ANIA,
    expenseId: null,
  };

  it('prefills the sheet from the entry, with its linked expense', () => {
    expect(settleFormFromEntry(settlement, ',')).toEqual({ from: BARTEK, to: ANIA, amount: '30,50', expenseId: null });
    expect(settleFormFromEntry({ ...settlement, expenseId: PIZZA }, ',').expenseId).toBe(PIZZA);
  });

  it('saves an untouched form as the entry itself (same id, date, currency, rate)', () => {
    expect(editedSettlement(settlement, settleFormFromEntry(settlement, ','), members)).toEqual({
      ok: true,
      value: toNewEntry(settlement),
    });
  });

  it('keeps the id and date when the amount or people change', () => {
    const form = { from: TOMEK, to: ANIA, amount: '12', expenseId: null };
    expect(editedSettlement(settlement, form, members)).toEqual({
      ok: true,
      value: { ...toNewEntry(settlement), from: TOMEK, amount: 1_200 },
    });
  });

  it('validates like a new settlement', () => {
    expect(editedSettlement(settlement, { from: ANIA, to: ANIA, amount: '', expenseId: null }, members)).toEqual({
      ok: false,
      errors: ['to', 'amount'],
    });
  });
});

describe('"Za co?" (ADR-0025)', () => {
  const blank = settleForm({ from: null, currency: 'PLN', separator: ',' });

  it('picking an open share fills from, to and the amount left', () => {
    const [share] = openShares([pizza], 'PLN', { from: TOMEK });
    expect(pickOpenShare(blank, share!, 'PLN', ',')).toEqual({ from: TOMEK, to: ANIA, amount: '30,00', expenseId: PIZZA });
  });

  it('picking none drops only the link', () => {
    const linked = { from: TOMEK, to: ANIA, amount: '30,00', expenseId: PIZZA };
    expect(pickOpenShare(linked, null, 'PLN', ',')).toEqual({ ...linked, expenseId: null });
  });

  it('changing from or to drops a link the pair no longer fits, and keeps one it still fits', () => {
    const linked = { from: TOMEK, to: ANIA, amount: '30,00', expenseId: PIZZA };
    expect(withMember(linked, 'from', BARTEK, pizza)).toEqual({ ...linked, from: BARTEK });
    expect(withMember(linked, 'to', BARTEK, pizza)).toEqual({ ...linked, to: BARTEK, expenseId: null });
    expect(withMember(linked, 'from', ANIA, pizza)).toMatchObject({ from: ANIA, expenseId: null });
    expect(withMember({ ...linked, expenseId: null }, 'to', BARTEK, undefined)).toMatchObject({ to: BARTEK, expenseId: null });
  });

  it('"Oznacz jako zwrócone" prefills the participant, the largest payer, the expense and what is left', () => {
    const partly = { ...pizza, kind: 'settlement' as const, id: id(80), from: TOMEK, to: ANIA, amount: 1_000, expenseId: PIZZA };
    const { title: _t, category: _c, receiptPhotoId: _r, payers: _p, split: _s, ...meta } = partly;
    expect(paidBackForm({ expense: pizza, memberId: TOMEK, entries: [pizza, meta], currency: 'PLN', separator: ',' })).toEqual({
      from: TOMEK,
      to: ANIA,
      amount: '20,00',
      expenseId: PIZZA,
    });
  });
});
