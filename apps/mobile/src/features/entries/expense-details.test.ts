import { describe, expect, it } from 'vitest';
import { expenseDetailsSummary } from './expense-details';

describe('expenseDetailsSummary', () => {
  const form = { date: '2026-07-12', category: 'other' as const, categoryChosen: false };

  it('reads "today" and "no category" for a fresh form', () => {
    expect(expenseDetailsSummary(form, '2026-07-12')).toEqual({
      date: { kind: 'today' },
      category: null,
    });
  });

  it('names another date and the category', () => {
    const summary = expenseDetailsSummary(
      { date: ' 2026-07-11 ', category: 'food', categoryChosen: false },
      '2026-07-12',
    );
    expect(summary).toEqual({ date: { kind: 'date', date: '2026-07-11' }, category: 'food' });
  });

  it('shows a half-typed date as typed', () => {
    expect(expenseDetailsSummary({ ...form, date: '2026-07' }, '2026-07-12').date).toEqual({
      kind: 'typed',
      text: '2026-07',
    });
  });

  it('names "other" once the user picked it', () => {
    expect(expenseDetailsSummary({ ...form, categoryChosen: true }, '2026-07-12').category).toBe('other');
  });
});
