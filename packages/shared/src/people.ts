import { z } from 'zod';
import type { Transfer } from './ledger';
import { Id, LocalDate } from './model';
import { CurrencyCode } from './money';

/** What is between me and one person in one group: positive = they pay me, negative = I pay them. */
export interface AmountInGroup {
  groupId: Id;
  /** The group's base currency. */
  currency: CurrencyCode;
  amount: number;
}

/** Balance with a person (GLOSSARY) in one currency, with the groups it adds up from. */
export interface PersonBalance<G extends AmountInGroup = AmountInGroup> {
  currency: CurrencyCode;
  net: number;
  groups: G[];
}

/** The groups whose amount is known; `null` marks a group whose settle-up can't be computed. */
export function countedGroups<G extends { amount: number | null }>(groups: readonly G[]): (G & { amount: number })[] {
  return groups.filter((g): g is G & { amount: number } => g.amount !== null);
}

/** The settle-up's transfers between two members, netted from `me`'s side: positive = `person` pays me. */
export function amountBetween(transfers: readonly Transfer[], me: Id, person: Id): number {
  return transfers.reduce((net, t) => {
    if (t.from === person && t.to === me) return net + t.amount;
    if (t.from === me && t.to === person) return net - t.amount;
    return net;
  }, 0);
}

/**
 * Balances with a person across groups, one per base currency and never
 * converted (ADR-0035). Groups with nothing between us are left out; a
 * currency stays when its groups cancel out, because they still need settling.
 */
export function personBalances<G extends AmountInGroup>(groups: readonly G[]): PersonBalance<G>[] {
  const byCurrency = new Map<CurrencyCode, PersonBalance<G>>();
  for (const group of groups) {
    if (group.amount === 0) continue;
    const balance = byCurrency.get(group.currency) ?? { currency: group.currency, net: 0, groups: [] };
    balance.net += group.amount;
    balance.groups.push(group);
    byCurrency.set(group.currency, balance);
  }
  return [...byCurrency.values()];
}

/** Whether both lists have the same groups with the same amounts, in any order. */
export function sameAmounts(
  a: readonly Pick<AmountInGroup, 'groupId' | 'amount'>[],
  b: readonly Pick<AmountInGroup, 'groupId' | 'amount'>[],
): boolean {
  const amounts = new Map(a.map((g) => [g.groupId, g.amount]));
  return amounts.size === b.length && b.every((g) => amounts.get(g.groupId) === g.amount);
}

const unique = <T>(values: readonly T[]) => new Set(values).size === values.length;

/**
 * Settling the whole balance with a person in one currency: one settlement per
 * group, with the amounts the user saw (the API refuses stale ones) and
 * client-generated ids, so a retry can't record them twice.
 */
export const PersonSettlement = z.strictObject({
  currency: CurrencyCode,
  /** The device's calendar day; each group's settlement is dated by `defaultEntryDate`. */
  today: LocalDate,
  settlements: z
    .array(z.strictObject({ id: Id, groupId: Id, amount: z.int().refine((amount) => amount !== 0, 'Nothing to settle') }))
    .min(1)
    .refine((list) => unique(list.map((s) => s.id)) && unique(list.map((s) => s.groupId)), 'Duplicate settlement'),
});
export type PersonSettlement = z.infer<typeof PersonSettlement>;

/** "Przypomnij" about the whole balance with a person in one currency. */
export const PersonNudge = z.strictObject({ currency: CurrencyCode });
export type PersonNudge = z.infer<typeof PersonNudge>;
