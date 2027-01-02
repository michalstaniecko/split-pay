import { type Category, LocalDate } from '@split-pay/shared';
import type { ExpenseForm } from './expense-draft';

/**
 * What the date and category rows of the full expense form say, before translation:
 * - `date`: `today`, another valid date, or what was typed while it isn't a date yet;
 * - `category`: `null` for "no category" (`other` the user didn't pick).
 */
export interface ExpenseDetailsSummary {
  date: { kind: 'today' } | { kind: 'date'; date: LocalDate } | { kind: 'typed'; text: string };
  category: Category | null;
}

export function expenseDetailsSummary(
  form: Pick<ExpenseForm, 'date' | 'category' | 'categoryChosen'>,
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
  };
}
