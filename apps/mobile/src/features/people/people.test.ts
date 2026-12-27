import { describe, expect, it } from 'vitest';
import { balanceDirection, groupsWithoutPayments, peopleTotals, peopleView, remindedToday } from './people';
import type { CountedGroup, PeopleData } from './people-query';

const group = (name: string, amount: number, currency = 'PLN', nextNudgeAt: string | null = null): CountedGroup => ({
  groupId: name,
  name,
  emoji: '🏠',
  color: '#1E88E5',
  currency,
  memberId: `${name}-member`,
  amount,
  nextNudgeAt,
});

const person = (userId: string, displayName: string | null, groups: PeopleData['people'][number]['groups']) => ({
  userId,
  displayName,
  avatarUrl: null,
  groups,
});

const data: PeopleData = {
  people: [
    person('tomek', 'Tomek', [group('Narty', -6_400)]),
    person('kasia', 'Kasia', [group('Flat', -4_620), group('Trip', 12_450), group('Rome', 1_800, 'EUR'), group('Gift', 0)]),
    person('lukasz', 'Łukasz', [group('Gift', 0)]),
  ],
  pinned: ['tomek', 'kasia'],
  withoutAccount: ['Zosia', 'Ala'],
};

describe('peopleView', () => {
  const view = peopleView(data, 'pl');

  it('lists everyone by name and pinned people in pinning order', () => {
    expect(view.everyone.map((p) => p.name)).toEqual(['Kasia', 'Łukasz', 'Tomek']);
    expect(view.pinned.map((p) => p.name)).toEqual(['Tomek', 'Kasia']);
    expect(view.withoutAccount).toEqual(['Ala', 'Zosia']);
  });

  it('nets a person per currency and keeps groups with nothing between us apart', () => {
    const kasia = view.pinned[1]!;
    expect(kasia.balances.map(({ currency, net }) => [currency, net])).toEqual([
      ['PLN', 7_830],
      ['EUR', 1_800],
    ]);
    expect(groupsWithoutPayments(kasia).map((g) => g.name)).toEqual(['Gift']);
  });

  it('keeps a group that could not be counted out of the balance and out of "nothing between us"', () => {
    const broken = { ...group('Broken', 0), amount: null };
    const [kasia] = peopleView({ ...data, people: [person('kasia', 'Kasia', [broken])] }, 'pl').everyone;
    expect(kasia).toMatchObject({ balances: [], uncounted: [broken] });
    expect(groupsWithoutPayments(kasia!)).toEqual([]);
  });

  it('sums what I am owed and what I owe per currency, without netting people against each other', () => {
    expect(peopleTotals(view.pinned)).toEqual({
      owedToMe: [
        { currency: 'PLN', amount: 7_830 },
        { currency: 'EUR', amount: 1_800 },
      ],
      owedByMe: [{ currency: 'PLN', amount: 6_400 }],
    });
  });
});

describe('balanceDirection', () => {
  it.each([
    [[], 'settled'],
    [[0], 'even'],
    [[5, 0], 'theyPay'],
    [[-5], 'iPay'],
    [[5, -5], 'mixed'],
  ])('%j is %s', (nets, direction) => {
    expect(balanceDirection(nets.map((net) => ({ net })))).toBe(direction);
  });
});

describe('remindedToday', () => {
  const now = '2026-12-27T12:00:00.000Z';
  const later = '2026-12-28T09:00:00.000Z';

  it('is true while a group they owe me in is within the 24 h limit', () => {
    expect(remindedToday({ groups: [group('Trip', 100, 'PLN', later)] }, now)).toBe(true);
    expect(remindedToday({ groups: [group('Trip', 100, 'PLN', '2026-12-27T11:00:00.000Z')] }, now)).toBe(false);
  });

  it('ignores groups where I owe them', () => {
    expect(remindedToday({ groups: [group('Flat', -100, 'PLN', later), group('Trip', 200)] }, now)).toBe(false);
  });
});
