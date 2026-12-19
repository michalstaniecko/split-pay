import type { Transfer } from '../src/ledger';
import type { Entry, Split } from '../src/model';
import { ANIA, BARTEK, KASIA, TOMEK, ZOSIA } from '../src/test-fixtures';

const NAMES = new Map([
  [ANIA, 'Ania'],
  [BARTEK, 'Bartek'],
  [KASIA, 'Kasia'],
  [TOMEK, 'Tomek'],
  [ZOSIA, 'Zosia'],
]);

const name = (memberId: string) => NAMES.get(memberId) ?? memberId;
const amounts = (xs: readonly { memberId: string; amount: number }[]) =>
  xs.map((x) => `${name(x.memberId)} ${x.amount}`).join(', ');

function describeSplit(split: Split): string {
  switch (split.mode) {
    case 'equal':
      return `equally between ${split.memberIds.map(name).join(', ')}`;
    case 'exact':
      return `exact: ${amounts(split.amounts)}`;
    case 'shares':
      return `shares: ${split.weights.map((w) => `${name(w.memberId)} ×${w.weight}`).join(', ')}`;
    case 'commonPlusPersonal':
      return `personal: ${amounts(split.personal)}; rest equally between ${split.commonMemberIds.map(name).join(', ') || 'nobody'}`;
  }
}

function describeEntry(entry: Entry): string {
  const money = `${entry.amount} ${entry.currency}${entry.currency === 'PLN' ? '' : ` at ${entry.rateToBase}`}`;
  const deleted = entry.deletedAt === null ? '' : ' (deleted)';
  if (entry.kind === 'settlement') return `settlement${deleted}: ${name(entry.from)} paid ${name(entry.to)} ${money}`;
  const holders = entry.kind === 'expense' ? `paid by ${amounts(entry.payers)}` : `received by ${amounts(entry.recipients)}`;
  return `${entry.kind}${deleted}: ${money}, ${holders}; split ${describeSplit(entry.split)}`;
}

/** Entries in the app's words: amounts in minor units, members by fixture name. */
export function describeEntries(entries: readonly Entry[]): string {
  return ['Entries:', ...entries.map((e, i) => `  ${i + 1}. ${describeEntry(e)}`)].join('\n');
}

/** A failing case in the app's words: amounts in minor units, members by fixture name. */
export function settleUpStory(
  entries: readonly Entry[],
  balances: ReadonlyMap<string, number>,
  transfers: readonly Transfer[],
  leftOver: readonly [string, number][],
): string {
  return [
    describeEntries(entries),
    `Balances: ${[...balances].map(([id, amount]) => `${name(id)} ${amount}`).join(', ')}`,
    `Suggested transfers: ${transfers.map((t) => `${name(t.from)} → ${name(t.to)} ${t.amount}`).join(', ') || 'none'}`,
    `Still unsettled after paying them: ${leftOver.map(([id, amount]) => `${name(id)} ${amount}`).join(', ')}`,
  ].join('\n');
}
