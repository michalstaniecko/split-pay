import { describe, expect, it } from 'vitest';
import { amountBetween, countedGroups, personBalances, PersonSettlement, sameAmounts } from './people';
import { ANIA, BARTEK, KASIA, uuid } from './test-fixtures';

const flat = { groupId: uuid(1), currency: 'PLN' };
const trip = { groupId: uuid(2), currency: 'PLN' };
const rome = { groupId: uuid(3), currency: 'EUR' };

describe('amountBetween', () => {
  it('is positive for what they pay me and negative for what I pay them', () => {
    const transfers = [
      { from: KASIA, to: ANIA, amount: 700 },
      { from: BARTEK, to: ANIA, amount: 300 },
    ];
    expect(amountBetween(transfers, ANIA, KASIA)).toBe(700);
    expect(amountBetween(transfers, KASIA, ANIA)).toBe(-700);
  });

  it('is zero when we both settle with someone else', () => {
    expect(amountBetween([{ from: KASIA, to: ANIA, amount: 700 }], BARTEK, KASIA)).toBe(0);
  });
});

describe('personBalances', () => {
  it('nets groups of one currency and keeps currencies apart', () => {
    const groups = [
      { ...flat, amount: -4_620 },
      { ...rome, amount: 1_800 },
      { ...trip, amount: 12_450 },
    ];
    expect(personBalances(groups)).toEqual([
      { currency: 'PLN', net: 7_830, groups: [groups[0], groups[2]] },
      { currency: 'EUR', net: 1_800, groups: [groups[1]] },
    ]);
  });

  it('leaves out groups with nothing between us', () => {
    expect(personBalances([{ ...flat, amount: 0 }])).toEqual([]);
  });

  it('keeps a currency whose groups cancel out, so they can still be settled', () => {
    const groups = [
      { ...flat, amount: -500 },
      { ...trip, amount: 500 },
    ];
    expect(personBalances(groups)).toEqual([{ currency: 'PLN', net: 0, groups }]);
  });
});

describe('sameAmounts', () => {
  it('ignores the order but not a changed, missing or extra group', () => {
    const seen = [
      { ...flat, amount: -500 },
      { ...trip, amount: 700 },
    ];
    expect(sameAmounts(seen, [...seen].reverse())).toBe(true);
    expect(sameAmounts(seen, [seen[0]!, { ...trip, amount: 701 }])).toBe(false);
    expect(sameAmounts(seen, [seen[0]!])).toBe(false);
    expect(sameAmounts([seen[0]!], seen)).toBe(false);
  });
});

describe('PersonSettlement', () => {
  const settlement = { id: uuid(10), groupId: uuid(1), amount: -500 };
  const valid = { currency: 'PLN', today: '2026-07-11', settlements: [settlement] };

  it('takes one signed amount per group', () => {
    expect(PersonSettlement.safeParse(valid).success).toBe(true);
  });

  it.each([
    ['nothing to settle', []],
    ['a zero amount', [{ ...settlement, amount: 0 }]],
    ['a fraction', [{ ...settlement, amount: 1.5 }]],
    ['a group twice', [settlement, { ...settlement, id: uuid(11) }]],
    ['an id twice', [settlement, { ...settlement, groupId: uuid(2) }]],
  ])('refuses %s', (_, settlements) => {
    expect(PersonSettlement.safeParse({ ...valid, settlements }).success).toBe(false);
  });
});

describe('countedGroups', () => {
  it('drops groups without an amount but keeps settled ones', () => {
    expect(countedGroups([{ amount: null }, { amount: 0 }, { amount: -5 }])).toEqual([{ amount: 0 }, { amount: -5 }]);
  });
});
