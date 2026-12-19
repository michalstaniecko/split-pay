import type { ActivityPage, Change, Expense } from '@split-pay/shared';
import { describe, expect, it } from 'vitest';
import { activateLocale } from '../../i18n/i18n';
import { describeChange } from './describe-change';
import { canUndo } from './history';
import { parseActivityPage, parseChange, type ReceivedChange } from './received-change';

const id = (n: number) => `00000000-0000-4000-8000-${n.toString().padStart(12, '0')}`;
const ANIA = id(1);

const pizza: Expense = {
  kind: 'expense',
  id: id(500),
  groupId: id(100),
  version: 1,
  createdBy: id(200),
  createdByMember: null,
  createdAt: '2026-07-11T10:00:00.000Z',
  updatedAt: '2026-07-11T10:00:00.000Z',
  deletedAt: null,
  date: '2026-07-11',
  amount: 10_000,
  currency: 'PLN',
  rateToBase: '1',
  title: 'Pizza',
  category: 'food',
  receiptPhotoId: null,
  payers: [{ memberId: ANIA, amount: 10_000 }],
  split: { mode: 'equal', memberIds: [ANIA] },
};
const loan = { ...pizza, kind: 'loan' };

const meta = {
  id: id(900),
  groupId: id(100),
  targetId: pizza.id,
  actorMemberId: ANIA,
  createdAt: '2026-07-11T12:00:00.000Z',
  undoesChangeId: null,
  undoneByChangeId: null,
};
/** A change as a newer API may send it: its snapshots typed loosely. */
const change = (fields: Record<string, unknown>) => ({ ...meta, ...fields }) as Change;

const describeIn = (locale: 'pl' | 'en', received: ReceivedChange) => {
  activateLocale(locale);
  return describeChange(received, {
    locale,
    memberName: () => 'Ania',
    categoryName: (category) => category,
    splitModeName: (mode) => mode,
  }).title;
};

describe('parseChange', () => {
  it('reads entry snapshots this build knows, an unknown category as other', () => {
    const edit = change({ kind: 'entry.edit', before: pizza, after: { ...pizza, category: 'pets', version: 2 } });
    expect(parseChange(edit)).toEqual({ ...edit, after: { ...pizza, category: 'other', version: 2 } });
  });

  it.each([
    ['an added entry of an unknown kind', { kind: 'entry.create', before: null, after: loan }],
    ['an entry edited into an unknown kind', { kind: 'entry.edit', before: pizza, after: loan }],
    ['an entry edited from an unknown split mode', { kind: 'entry.edit', before: { ...pizza, split: { mode: 'percent' } }, after: pizza }],
  ])('makes %s unsupported: "Update the app…" and no "Cofnij"', (_, fields) => {
    const received = parseChange(change(fields));
    expect(received).toEqual({ ...meta, kind: 'entry.unsupported' });
    expect(describeIn('pl', received)).toBe('Zaktualizuj aplikację, aby zobaczyć ten wpis');
    expect(describeIn('en', received)).toBe('Update the app to see this entry');
    expect(canUndo(received, { archivedAt: null })).toBe(false);
  });

  it('leaves changes of anything but entries as they are', () => {
    const rename = change({ kind: 'member.rename', before: { displayName: 'A' }, after: { displayName: 'B' } });
    expect(parseChange(rename)).toBe(rename);
  });

  it('parses every item of an Activity page, keeping the rest of each item', () => {
    const page = {
      items: [{ ...change({ kind: 'entry.create', before: null, after: loan }), group: { id: id(100), name: 'Mazury', emoji: '⛵', color: '#1E88E5' }, byMe: false }],
      memberNames: { [ANIA]: 'Ania' },
      nextCursor: null,
    } as ActivityPage;
    expect(parseActivityPage(page).items).toEqual([{ ...meta, kind: 'entry.unsupported', group: page.items[0]!.group, byMe: false }]);
  });
});
