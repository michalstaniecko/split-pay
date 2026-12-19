import { describe, expect, it } from 'vitest';
import type { enqueueDelete, enqueueEdit } from '../offline/offline-changes';
import { conversationItems } from './conversation';
import type { useDeleteEntry, useEditEntry } from './entries-query';
import type { editScreen, entryActions } from './entry-edit';
import { knownEntries, parseEntries, parseEntry, receivedKind, type UnsupportedEntry } from './received-entry';

const GROUP = '00000000-0000-4000-8000-000000000100';
const ANIA = '00000000-0000-4000-8000-000000000001';
const BARTEK = '00000000-0000-4000-8000-000000000002';

const expense = (overrides: Record<string, unknown> = {}): Record<string, unknown> => ({
  kind: 'expense',
  id: '00000000-0000-4000-8000-000000001000',
  groupId: GROUP,
  version: 1,
  createdBy: '00000000-0000-4000-8000-000000000200',
  createdByMember: ANIA,
  createdAt: '2026-07-10T10:00:00Z',
  updatedAt: '2026-07-10T10:00:00Z',
  deletedAt: null,
  date: '2026-07-10',
  amount: 3000,
  currency: 'PLN',
  rateToBase: '1',
  title: 'Pizza',
  category: 'food',
  receiptPhotoId: null,
  payers: [{ memberId: ANIA, amount: 3000 }],
  split: { mode: 'equal', memberIds: [ANIA, BARTEK] },
  ...overrides,
});

describe('parseEntry', () => {
  it('reads a known entry as it is', () => {
    expect(parseEntry(expense())).toEqual(expense());
  });

  it('drops fields this build does not know', () => {
    expect(parseEntry(expense({ tip: 500 }))).toEqual(expense());
  });

  it('reads an unknown category as other', () => {
    expect(parseEntry(expense({ category: 'pets' }))).toEqual(expense({ category: 'other' }));
  });

  it.each([
    ['an unknown kind', expense({ kind: 'loan' })],
    ['an unknown split mode', expense({ split: { mode: 'percent', percents: [] } })],
    ['a known kind this build rejects', expense({ currency: 'bitcoin' })],
  ])('makes %s unsupported, keeping what a list row needs and the payload', (_, payload) => {
    expect(parseEntry(payload)).toEqual({
      kind: 'unsupported',
      id: payload.id,
      groupId: GROUP,
      date: '2026-07-10',
      createdAt: '2026-07-10T10:00:00Z',
      updatedAt: '2026-07-10T10:00:00Z',
      deletedAt: null,
      payload,
    });
  });

  it('gives null when not even a list row can be placed', () => {
    expect(parseEntry({ kind: 'loan', id: 'not-a-uuid' })).toBeNull();
    expect(parseEntry('garbage')).toBeNull();
  });
});

describe('receivedKind', () => {
  it("keeps the kinds this build knows and reads any other as unsupported (the inbox preview's)", () => {
    expect(['expense', 'income', 'settlement', 'loan', 'toString'].map(receivedKind)).toEqual([
      'expense',
      'income',
      'settlement',
      'unsupported',
      'unsupported',
    ]);
  });
});

describe('parseEntries', () => {
  it('skips what cannot be placed and keeps the rest', () => {
    const entries = parseEntries([expense(), null, expense({ id: '00000000-0000-4000-8000-000000001001', kind: 'loan' })]);
    expect(entries.map((e) => e.kind)).toEqual(['expense', 'unsupported']);
    expect(knownEntries(entries)).toEqual([expense()]);
  });
});

describe('an unsupported entry', () => {
  const loan = parseEntry(expense({ kind: 'loan' })) as UnsupportedEntry;
  const pizza = parseEntry(expense({ id: '00000000-0000-4000-8000-000000001001' }))!;

  it('keeps its place in the Conversation as a row with nothing to open, and counts in no day total', () => {
    const { items } = conversationItems([pizza, loan], { members: [], myMemberId: ANIA, baseCurrency: 'PLN' });
    // Same date and creation time: ordered by id, so the unsupported entry comes first.
    expect(items).toEqual([
      expect.objectContaining({ type: 'day', total: 3000 }),
      { type: 'unsupported', key: loan.id, entry: loan },
      expect.objectContaining({ type: 'entry', key: pizza.id }),
    ]);
  });

  it('is left out of what forms and balances read', () => {
    expect(knownEntries([pizza, loan])).toEqual([pizza]);
  });

  it('cannot reach any edit or delete entry point (checked by `pnpm typecheck`)', () => {
    type EditBase = Parameters<ReturnType<typeof useEditEntry>['mutate']>[0]['base'];
    type DeleteInput = Parameters<ReturnType<typeof useDeleteEntry>['mutate']>[0];
    // @ts-expect-error the edit mutation takes only a known entry
    const edited: EditBase = loan;
    // @ts-expect-error the delete mutation takes only a known entry
    const deleted: DeleteInput = loan;
    // @ts-expect-error the long-press menu is built for known entries only
    const menu: Parameters<typeof entryActions>[0] = loan;
    // @ts-expect-error "Edytuj" opens a form for known entries only
    const form: Parameters<typeof editScreen>[0] = loan;
    // @ts-expect-error an offline edit is queued for a known entry only
    const queuedEdit: Parameters<typeof enqueueEdit>[1] = loan;
    // @ts-expect-error an offline delete is queued for a known entry only
    const queuedDelete: Parameters<typeof enqueueDelete>[1] = loan;
    expect([edited, deleted, menu, form, queuedEdit, queuedDelete]).toHaveLength(6);
  });
});
