import { entryEffect } from './ledger';
import { convert, type CurrencyCode } from './money';
import type { Entry, Expense, Id, Settlement } from './model';

/**
 * Paid-back status (GLOSSARY, ADR-0025): whether a participant has returned
 * their share of an expense, derived from their linked settlements — never
 * stored.
 */
export type PaidBackState = 'owes' | 'partly' | 'paid';

/** One participant's paid-back status of an expense; amounts in the base currency. */
export interface ParticipantPaidBack {
  memberId: Id;
  status: PaidBackState;
  /** Their share of the expense. */
  share: number;
  /** The sum of their live settlements linked to the expense. */
  returned: number;
  /** What is still to pay back ("zostało X"), 0 once paid back. */
  remaining: number;
  /** How much more than the share they paid back ("nadpłata X"). */
  overpaid: number;
}

/**
 * The paid-back status of every participant of an expense who is not one of
 * its payers: the sum of all their live settlements linked to it, whoever
 * received them, against their share — both in the base currency, each
 * entry with its frozen rate. Follows later edits of the expense; works for
 * a deleted one too (its settlements keep the link). Ordered by member id,
 * then anyone removed from the split.
 */
export function paidBackStatus(
  expense: Expense,
  entries: readonly Entry[],
  baseCurrency: CurrencyCode,
): ParticipantPaidBack[] {
  const payers = new Set(expense.payers.map((p) => p.memberId));
  const returned = new Map<Id, number>();
  for (const e of entries) {
    if (e.kind !== 'settlement' || e.expenseId !== expense.id || e.deletedAt !== null) continue;
    const amount = convert(e.amount, e.rateToBase, e.currency, baseCurrency);
    returned.set(e.from, (returned.get(e.from) ?? 0) + amount);
  }
  const shares = new Map(entryEffect(expense, baseCurrency).consumed.map((c) => [c.memberId, c.amount]));
  // Someone removed from the split after paying back keeps a row (share 0, all of it overpaid).
  const memberIds = new Set([...shares.keys(), ...returned.keys()]);
  return [...memberIds]
    .filter((memberId) => !payers.has(memberId))
    .map((memberId) => {
      const share = shares.get(memberId) ?? 0;
      const back = returned.get(memberId) ?? 0;
      return {
        memberId,
        status: back >= share ? 'paid' : back > 0 ? 'partly' : 'owes',
        share,
        returned: back,
        remaining: Math.max(share - back, 0),
        overpaid: Math.max(back - share, 0),
      };
    });
}

/**
 * The expense a settlement pays back (ADR-0025): the expense itself while it
 * is live, `'deleted'` once it is gone (deleted, or missing from a list of
 * live entries — the settlement keeps the link), `null` for a plain settlement.
 */
export function linkedExpenseOf(
  settlement: Pick<Settlement, 'expenseId'>,
  entries: readonly Entry[],
): Expense | 'deleted' | null {
  if (!settlement.expenseId) return null;
  const expense = entries.find((e): e is Expense => e.kind === 'expense' && e.id === settlement.expenseId);
  return expense && expense.deletedAt === null ? expense : 'deleted';
}

/** The payer who paid the most of an expense (the first listed on a tie): the suggested recipient. */
export function largestPayer(expense: Pick<Expense, 'payers'>): Id {
  return expense.payers.reduce((max, p) => (p.amount > max.amount ? p : max)).memberId;
}

/**
 * Whether a settlement from `from` to `to` can stay linked to the expense: the
 * sender is not one of its payers and the recipient is. Either side not chosen
 * yet fits. The settle sheet drops the link when the pair stops fitting.
 */
export function linkFits(expense: Pick<Expense, 'payers'>, pair: { from?: Id | null; to?: Id | null }): boolean {
  const payers = new Set(expense.payers.map((p) => p.memberId));
  return (!pair.from || !payers.has(pair.from)) && (!pair.to || payers.has(pair.to));
}

/** A participant's share of an expense not fully paid back yet — an item of the "Za co?" list. */
export interface OpenShare {
  expense: Expense;
  /** The participant who owes it: the settlement's `from`. */
  memberId: Id;
  /** The recipient: the chosen one, or the expense's largest payer. */
  to: Id;
  /** What is left to pay back, in the base currency. */
  remaining: number;
}

/**
 * The open shares for the settle sheet's "Za co?" list: shares of live
 * expenses whose participant is not a payer and still has something left to
 * pay back, newest expense first. Filtered by the chosen sender (`from`) and
 * recipient (`to`, which must be a payer); all of them when neither is chosen.
 * When editing a settlement, leave it out of `entries` so its own amount
 * counts as open.
 */
export function openShares(
  entries: readonly Entry[],
  baseCurrency: CurrencyCode,
  filter: { from?: Id | null; to?: Id | null },
): OpenShare[] {
  const expenses = entries
    .filter((e): e is Expense => e.kind === 'expense' && e.deletedAt === null)
    .filter((e) => !filter.to || e.payers.some((p) => p.memberId === filter.to))
    .sort((a, b) => compareDesc(a.date, b.date) || compareDesc(a.createdAt, b.createdAt));
  return expenses.flatMap((expense) =>
    paidBackStatus(expense, entries, baseCurrency)
      .filter((p) => p.remaining > 0 && (!filter.from || p.memberId === filter.from))
      .map((p) => ({ expense, memberId: p.memberId, to: filter.to || largestPayer(expense), remaining: p.remaining })),
  );
}

const compareDesc = (a: string, b: string) => (a < b ? 1 : a > b ? -1 : 0);
