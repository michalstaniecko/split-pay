import { type Category, defaultEntryDate, LocalDate, suggestCategory } from '@split-pay/shared';
import type { ReceiptDraft } from '../photos/photo-draft';
import { type ExpenseForm, type ExpenseGroup, todayLocalDate } from './expense-draft';

/**
 * What the collapsed "More details" section of the full expense form (#149)
 * says about its fields, before translation:
 * - `date`: `today`, another valid date, or what was typed while it isn't a date yet;
 * - `category`: `null` for "no category" (`other` the user didn't pick);
 * - `receipt`: a receipt photo is attached.
 */
export interface ExpenseDetailsSummary {
  date: { kind: 'today' } | { kind: 'date'; date: LocalDate } | { kind: 'typed'; text: string };
  category: Category | null;
  receipt: boolean;
}

export function expenseDetailsSummary(
  form: Pick<ExpenseForm, 'date' | 'category' | 'categoryChosen'>,
  receipt: ReceiptDraft,
  today: LocalDate,
): ExpenseDetailsSummary {
  const typed = form.date.trim();
  const date: ExpenseDetailsSummary['date'] = !LocalDate.safeParse(typed).success
    ? { kind: 'typed', text: typed }
    : typed === today
      ? { kind: 'today' }
      : { kind: 'date', date: typed };
  return {
    date,
    category: form.category === 'other' && !form.categoryChosen ? null : form.category,
    receipt: receipt.kind !== 'none',
  };
}

/**
 * Whether "More details" starts expanded: when a receipt is attached (also a
 * photo just taken with 📷 in the composer), and when editing an entry whose
 * category or date isn't what the form would have filled in itself — a
 * category other than the one suggested from the title, or a date other than
 * the default date on the day the entry was created.
 */
export function detailsStartExpanded(input: {
  form: Pick<ExpenseForm, 'title' | 'category' | 'date'>;
  receipt: ReceiptDraft;
  /** The entry being edited; `undefined` for a new one. */
  editing: { createdAt: string } | undefined;
  group: Pick<ExpenseGroup, 'startDate' | 'endDate'>;
}): boolean {
  if (input.receipt.kind !== 'none') return true;
  if (!input.editing) return false;
  if (input.form.category !== suggestCategory(input.form.title)) return true;
  const createdOn = todayLocalDate(new Date(input.editing.createdAt));
  return input.form.date !== defaultEntryDate(createdOn, input.group);
}
