import { describe, expect, it } from 'vitest';
import { knownEntries, parseEntries, parseEntry } from './received-entry';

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

describe('parseEntries', () => {
  it('skips what cannot be placed and keeps the rest', () => {
    const entries = parseEntries([expense(), null, expense({ id: '00000000-0000-4000-8000-000000001001', kind: 'loan' })]);
    expect(entries.map((e) => e.kind)).toEqual(['expense', 'unsupported']);
    expect(knownEntries(entries)).toEqual([expense()]);
  });
});
