import {
  type Allocation,
  type CurrencyCode,
  type Member,
  type MinorAmount,
  minorUnitDigits,
  mergeAllocations,
  type ReceiptBox,
  type ReceiptReading,
  resolveSplit,
  splitEvenly,
} from '@split-pay/shared';
import { decimalText, parseAmountInput } from '../entries/amount-input';
import { type ExpenseForm, withCurrency } from '../entries/expense-draft';
import { effectiveParticipants } from '../entries/split-form';

/** Who an item is for: shared evenly, or typed amounts per member. Nobody = it stays unassigned. */
export type ItemAssignment =
  | { kind: 'even'; memberIds: string[] }
  | { kind: 'amounts'; amounts: Record<string, MinorAmount> };

/** One amount on the receipt photo: put there by hand, or proposed by a receipt reading (ADR-0036). */
export interface ReceiptItem {
  id: string;
  source: 'typed' | 'read';
  /** What it is, in the app's language when read; `null` for an amount typed by hand. */
  name: string | null;
  amount: MinorAmount;
  /** Already taken off `amount`; zero or negative. */
  discount: MinorAmount;
  /** The reading wasn't sure of the amount and nobody has checked it yet. */
  unsure: boolean;
  /** Where it is on the photo; a typed amount is a point (no size). `null` when the reading gave no place. */
  place: ReceiptBox | null;
  assignment: ItemAssignment;
}

/** Who covers the part of the total that no item assigns. */
export type UnassignedRule = 'sharedEvenly' | 'payer';

/** Amounts per member worked out on a receipt photo; the expense form keeps only their sums. */
export interface ReceiptSplit {
  currency: CurrencyCode;
  total: MinorAmount | null;
  /** The total the reading found on the receipt; the one in use is `total`. */
  printedTotal: MinorAmount | null;
  items: ReceiptItem[];
  unassigned: UnassignedRule;
  /** Who shares the unassigned part evenly: the expense form's participants when the split was opened. */
  sharedBy: string[];
}

const sum = (amounts: readonly number[]) => amounts.reduce((acc, amount) => acc + amount, 0);

/** The split to show for a form: the previous one when it still matches the form, otherwise a new one. */
export function receiptSplitFromForm(
  form: Pick<ExpenseForm, 'amount' | 'currency' | 'participantIds'>,
  members: readonly Member[],
  previous?: ReceiptSplit,
): ReceiptSplit {
  const digits = minorUnitDigits(form.currency);
  const total = parseAmountInput(form.amount, digits);
  const sharedBy = effectiveParticipants(form.participantIds, members);
  if (previous && minorUnitDigits(previous.currency) === digits) {
    return {
      ...previous,
      currency: form.currency,
      total,
      sharedBy: previous.unassigned === 'payer' ? previous.sharedBy : sharedBy,
    };
  }
  return { currency: form.currency, total, printedTotal: null, items: [], unassigned: 'sharedEvenly', sharedBy };
}

/**
 * The split with the lines of a reading. A typed total stays when the receipt
 * is in the same currency: the difference is shown, never settled silently.
 */
export function withReading(split: ReceiptSplit, reading: ReceiptReading, newId: () => string): ReceiptSplit {
  const items = reading.lines.map(
    (line): ReceiptItem => ({
      id: newId(),
      source: 'read',
      name: line.translation ?? line.text,
      amount: line.amount,
      discount: line.discount,
      unsure: line.unsure,
      place: line.box,
      assignment: { kind: 'even', memberIds: [] },
    }),
  );
  const typedTotal = reading.currency === split.currency ? split.total : null;
  return {
    ...split,
    currency: reading.currency,
    total: typedTotal ?? reading.total ?? sum(items.map((item) => item.amount)),
    printedTotal: reading.total,
    items,
  };
}

/** Each member's part of an item; empty while it is unassigned. */
export function itemShares({ amount, assignment }: Pick<ReceiptItem, 'amount' | 'assignment'>): Allocation[] {
  if (assignment.kind === 'even') {
    return assignment.memberIds.length === 0 ? [] : splitEvenly(amount, assignment.memberIds);
  }
  return Object.entries(assignment.amounts).flatMap(([memberId, part]) => (part > 0 ? [{ memberId, amount: part }] : []));
}

export const itemMemberIds = (item: Pick<ReceiptItem, 'amount' | 'assignment'>): string[] =>
  item.assignment.kind === 'even' ? item.assignment.memberIds : itemShares(item).map((share) => share.memberId);

const assignedShares = (split: ReceiptSplit) => mergeAllocations(split.items.flatMap(itemShares));

/** The part of the total nobody is assigned to; negative when the assigned amounts exceed it. */
export function unassignedAmount(split: ReceiptSplit): MinorAmount | null {
  return split.total === null ? null : split.total - sum(assignedShares(split).map((share) => share.amount));
}

const unassignedMemberIds = (split: ReceiptSplit, payerMemberId: string) =>
  split.unassigned === 'payer' ? [payerMemberId] : split.sharedBy;

/** What everyone pays, worked out like the saved expense (`resolveSplit`). Without a usable total: only the assigned amounts. */
export function memberTotals(split: ReceiptSplit, payerMemberId: string): Map<string, MinorAmount> {
  const personal = assignedShares(split);
  const unassigned = unassignedAmount(split);
  const shares =
    split.total === null || unassigned === null || unassigned < 0
      ? personal
      : resolveSplit(
          { mode: 'commonPlusPersonal', commonMemberIds: unassignedMemberIds(split, payerMemberId), personal },
          split.total,
        );
  return new Map(shares.map((share) => [share.memberId, share.amount]));
}

/** How the lines of a reading miss the total in use; `null` when they match or nothing was read. */
export function readingMismatch(split: ReceiptSplit): { itemsSum: MinorAmount; total: MinorAmount } | null {
  if (split.total === null || !split.items.some((item) => item.source === 'read')) return null;
  const itemsSum = sum(split.items.map((item) => item.amount));
  return itemsSum === split.total ? null : { itemsSum, total: split.total };
}

/** The amount that would make the items add up to the total, offered for an item the reading wasn't sure of. */
export function suggestedAmount(split: ReceiptSplit, item: ReceiptItem): MinorAmount | null {
  const mismatch = readingMismatch(split);
  if (!mismatch || !item.unsure) return null;
  const amount = item.amount - (mismatch.itemsSum - mismatch.total);
  return amount > 0 ? amount : null;
}

/** Totals worth offering instead of the one in use: the printed one and the sum of the read lines. */
export function suggestedTotals(split: ReceiptSplit): MinorAmount[] {
  const itemsSum = readingMismatch(split)?.itemsSum;
  const candidates = [split.printedTotal, itemsSum ?? null];
  return [...new Set(candidates)].filter((total): total is MinorAmount => total !== null && total !== split.total);
}

export function withItem(split: ReceiptSplit, item: ReceiptItem): ReceiptSplit {
  const exists = split.items.some((other) => other.id === item.id);
  return {
    ...split,
    items: exists ? split.items.map((other) => (other.id === item.id ? item : other)) : [...split.items, item],
  };
}

export const withoutItem = (split: ReceiptSplit, itemId: string): ReceiptSplit => ({
  ...split,
  items: split.items.filter((item) => item.id !== itemId),
});

/** Adds or removes a member from an evenly shared item. */
export function withToggledMember(item: ReceiptItem, memberId: string): ReceiptItem {
  const memberIds = itemMemberIds(item);
  return {
    ...item,
    assignment: {
      kind: 'even',
      memberIds: memberIds.includes(memberId) ? memberIds.filter((id) => id !== memberId) : [...memberIds, memberId],
    },
  };
}

/** Whether the split can go back to the form: a total that the assigned amounts don't exceed. */
export function canApply(split: ReceiptSplit): boolean {
  const unassigned = unassignedAmount(split);
  return unassigned !== null && unassigned >= 0;
}

/**
 * The form with the split worked out on the photo, as "common + personal
 * items" (or an equal split while nothing is assigned), which every installed
 * app version can show.
 */
export function withReceiptSplit(form: ExpenseForm, split: ReceiptSplit, baseCurrency: CurrencyCode): ExpenseForm {
  if (split.total === null) return form;
  const digits = minorUnitDigits(split.currency);
  const inCurrency = split.currency === form.currency ? form : withCurrency(form, split.currency, baseCurrency);
  const personal = Object.fromEntries(
    assignedShares(split).map((share) => [share.memberId, decimalText(share.amount, digits, '.')]),
  );
  const nothingAssigned = Object.keys(personal).length === 0;
  return {
    ...inCurrency,
    amount: decimalText(split.total, digits, '.'),
    participantIds: unassignedMemberIds(split, form.payerMemberId),
    split: nothingAssigned
      ? { ...form.split, mode: 'equal', personal }
      : { ...form.split, mode: 'commonPlusPersonal', personal },
  };
}
