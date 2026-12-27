import { countedGroups, memberName, type PersonBalance, personBalances } from '@split-pay/shared';
import type { CountedGroup, PeopleData, PersonGroup } from './people-query';

/** A person (GLOSSARY) as the screens show them. */
export interface PersonView {
  userId: string;
  name: string;
  avatarUrl: string | null;
  pinned: boolean;
  /** Every active group we share, most recent activity first. */
  groups: PersonGroup[];
  /** One per currency; empty when nothing is left between us in the groups that could be counted. */
  balances: PersonBalance<CountedGroup>[];
  /** Groups whose settle-up can't be computed, so "settled" can't be claimed. */
  uncounted: PersonGroup[];
}

export interface PeopleView {
  /** Everyone who can be pinned, by name. */
  everyone: PersonView[];
  /** In pinning order. */
  pinned: PersonView[];
  withoutAccount: string[];
}

export function peopleView(data: PeopleData, locale: string): PeopleView {
  const views = data.people.map(
    (person): PersonView => ({
      userId: person.userId,
      name: memberName(person, locale),
      avatarUrl: person.avatarUrl,
      pinned: data.pinned.includes(person.userId),
      groups: person.groups,
      balances: personBalances(countedGroups(person.groups)),
      uncounted: person.groups.filter((g) => g.amount === null),
    }),
  );
  const byName = new Intl.Collator(locale).compare;
  return {
    everyone: [...views].sort((a, b) => byName(a.name, b.name)),
    pinned: data.pinned.flatMap((userId) => views.find((v) => v.userId === userId) ?? []),
    withoutAccount: [...data.withoutAccount].sort(byName),
  };
}

export type BalanceDirection = 'theyPay' | 'iPay' | 'mixed' | 'even' | 'settled';

/** Which way the money goes on balance; `mixed` when it differs between currencies, `even` when groups cancel out. */
export function balanceDirection(balances: readonly Pick<PersonBalance, 'net'>[]): BalanceDirection {
  if (balances.length === 0) return 'settled';
  const theyPay = balances.some((b) => b.net > 0);
  const iPay = balances.some((b) => b.net < 0);
  if (theyPay && iPay) return 'mixed';
  if (theyPay) return 'theyPay';
  return iPay ? 'iPay' : 'even';
}

export interface CurrencyTotal {
  currency: string;
  amount: number;
}

/** What these people pay me and what I pay them, summed per currency; both sides positive. */
export function peopleTotals(people: readonly Pick<PersonView, 'balances'>[]): {
  owedToMe: CurrencyTotal[];
  owedByMe: CurrencyTotal[];
} {
  const nets = people.flatMap((p) => p.balances);
  const sum = (sign: 1 | -1): CurrencyTotal[] => {
    const totals = new Map<string, number>();
    for (const { currency, net } of nets) {
      if (net * sign > 0) totals.set(currency, (totals.get(currency) ?? 0) + net * sign);
    }
    return [...totals].map(([currency, amount]) => ({ currency, amount }));
  };
  return { owedToMe: sum(1), owedByMe: sum(-1) };
}

/** Whether "Przypomnij" is off because the person was nudged in the last 24 h in a group they owe me in. */
export function remindedToday(balance: { groups: readonly Pick<CountedGroup, 'amount' | 'nextNudgeAt'>[] }, now: string): boolean {
  return balance.groups.some((g) => g.amount > 0 && g.nextNudgeAt !== null && Date.parse(g.nextNudgeAt) > Date.parse(now));
}

/** Groups we share with nothing to pay between us. */
export function groupsWithoutPayments(person: Pick<PersonView, 'groups'>): PersonGroup[] {
  return person.groups.filter((g) => g.amount === 0);
}
