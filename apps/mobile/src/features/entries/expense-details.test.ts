import { describe, expect, it } from 'vitest';
import type { LocalPhoto } from '../photos/photo-draft';
import { detailsStartExpanded, expenseDetailsSummary } from './expense-details';

const photo: LocalPhoto = { uri: 'file:///receipt.jpg', size: 1000, width: 100, height: 100 };
const trip = { startDate: '2026-07-10', endDate: '2026-07-14' };
const noTrip = { startDate: null, endDate: null };
// Local noon, so the local calendar date is the 12th in any time zone the tests run in.
const createdOn12th = new Date(2026, 6, 12, 12, 0).toISOString();

describe('expenseDetailsSummary', () => {
  const form = { date: '2026-07-12', category: 'other' as const, categoryChosen: false };

  it('reads "today · no category · no receipt" for a fresh form', () => {
    expect(expenseDetailsSummary(form, { kind: 'none' }, '2026-07-12')).toEqual({
      date: { kind: 'today' },
      category: null,
      receipt: false,
    });
  });

  it('names another date, the category and an attached receipt', () => {
    const summary = expenseDetailsSummary(
      { date: ' 2026-07-11 ', category: 'food', categoryChosen: false },
      { kind: 'stored', photoId: 'p' },
      '2026-07-12',
    );
    expect(summary).toEqual({ date: { kind: 'date', date: '2026-07-11' }, category: 'food', receipt: true });
  });

  it('shows a half-typed date as typed', () => {
    expect(expenseDetailsSummary({ ...form, date: '2026-07' }, { kind: 'none' }, '2026-07-12').date).toEqual({
      kind: 'typed',
      text: '2026-07',
    });
  });

  it('names "other" once the user picked it', () => {
    expect(expenseDetailsSummary({ ...form, categoryChosen: true }, { kind: 'none' }, '2026-07-12').category).toBe('other');
  });

  it('counts a local photo as a receipt', () => {
    expect(expenseDetailsSummary(form, { kind: 'local', photo }, '2026-07-12').receipt).toBe(true);
  });
});

describe('detailsStartExpanded', () => {
  const plain = { title: 'Różne', category: 'other' as const, date: '2026-07-12' };

  it('starts collapsed for a new expense', () => {
    expect(detailsStartExpanded({ form: { ...plain, date: '2026-07-01' }, receipt: { kind: 'none' }, editing: undefined, group: trip })).toBe(false);
  });

  it('starts expanded for a new expense with a photo taken in the composer', () => {
    expect(detailsStartExpanded({ form: plain, receipt: { kind: 'local', photo }, editing: undefined, group: trip })).toBe(true);
  });

  it('starts collapsed when editing an entry with the default category and date', () => {
    expect(detailsStartExpanded({ form: plain, receipt: { kind: 'none' }, editing: { createdAt: createdOn12th }, group: trip })).toBe(false);
    // The suggested category is a default too.
    const pizza = { ...plain, title: 'Pizza', category: 'food' as const };
    expect(detailsStartExpanded({ form: pizza, receipt: { kind: 'none' }, editing: { createdAt: createdOn12th }, group: trip })).toBe(false);
  });

  it('starts expanded when editing an entry with a receipt', () => {
    expect(
      detailsStartExpanded({ form: plain, receipt: { kind: 'stored', photoId: 'p' }, editing: { createdAt: createdOn12th }, group: trip }),
    ).toBe(true);
  });

  it('starts expanded when editing an entry with a hand-picked category', () => {
    const picked = { ...plain, category: 'entertainment' as const };
    expect(detailsStartExpanded({ form: picked, receipt: { kind: 'none' }, editing: { createdAt: createdOn12th }, group: trip })).toBe(true);
  });

  it('starts expanded when editing an entry dated another day than it was added', () => {
    const earlier = { ...plain, date: '2026-07-11' };
    expect(detailsStartExpanded({ form: earlier, receipt: { kind: 'none' }, editing: { createdAt: createdOn12th }, group: noTrip })).toBe(true);
  });

  it('takes the trip range into account for the default date', () => {
    // Added after the trip: the default date was the trip's last day.
    const after = new Date(2026, 6, 20, 12, 0).toISOString();
    const lastDay = { ...plain, date: '2026-07-14' };
    expect(detailsStartExpanded({ form: lastDay, receipt: { kind: 'none' }, editing: { createdAt: after }, group: trip })).toBe(false);
    expect(detailsStartExpanded({ form: lastDay, receipt: { kind: 'none' }, editing: { createdAt: after }, group: noTrip })).toBe(true);
  });
});
