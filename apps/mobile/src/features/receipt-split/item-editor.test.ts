import { describe, expect, it } from 'vitest';
import {
  afterKey,
  canSaveItem,
  editorFor,
  editorRemainder,
  type KeypadKey,
  savedItem,
  withDifferentAmounts,
  withEvenAmounts,
  withKey,
  withPressedMember,
} from './item-editor';
import type { ReceiptItem } from './receipt-split';

const item = (change: Partial<ReceiptItem> = {}): ReceiptItem => ({
  id: 'a',
  source: 'typed',
  name: null,
  amount: 0,
  discount: 0,
  unsure: false,
  place: null,
  assignment: { kind: 'even', memberIds: ['ania'] },
  ...change,
});
const typing = (keys: string, digits = 2) =>
  [...keys].reduce(
    (text, key) => afterKey(text, key === ',' ? 'separator' : key === '<' ? 'delete' : (key as KeypadKey), digits, ','),
    '',
  );

describe('afterKey', () => {
  it.each([
    ['1250', '1250'],
    ['12,50', '12,50'],
    ['12,505', '12,50'],
    [',5', '0,5'],
    ['05', '5'],
    ['12,<<', '1'],
    ['123456789', '1234567'],
  ])('%s gives %s', (keys, text) => expect(typing(keys)).toBe(text));

  it('has no separator in a currency without minor units', () => expect(typing('12,5', 0)).toBe('125'));
});

describe('the item editor', () => {
  it('replaces the old amount with the first key', () => {
    const editor = withKey(editorFor(item({ amount: 500 }), { isNew: false }), '7', 2, ',');
    expect(editor.item.amount).toBe(700);
  });

  it('splits into different amounts and back', () => {
    const shared = withPressedMember(editorFor(item({ amount: 5_600 }), { isNew: false }), 'bartek');
    const different = withKey(withPressedMember(withDifferentAmounts(shared, 'ania'), 'bartek'), '9', 2, ',');
    expect(different.item.assignment).toEqual({ kind: 'amounts', amounts: { ania: 2_800, bartek: 900 } });
    expect(editorRemainder(different)).toBe(1_900);
    expect(withEvenAmounts(different).item.assignment).toEqual({ kind: 'even', memberIds: ['ania', 'bartek'] });
  });

  it('saves only an amount that its parts fit in', () => {
    expect(canSaveItem(editorFor(item(), { isNew: true }))).toBe(false);
    expect(canSaveItem(editorFor(item({ amount: 500 }), { isNew: true }))).toBe(true);
    const tooMuch = item({ amount: 500, assignment: { kind: 'amounts', amounts: { ania: 600 } } });
    expect(canSaveItem(editorFor(tooMuch, { isNew: false }))).toBe(false);
  });

  it('needs a person for a typed amount, not for a read one', () => {
    const nobody = { amount: 500, assignment: { kind: 'even' as const, memberIds: [] } };
    expect(canSaveItem(editorFor(item(nobody), { isNew: true }))).toBe(false);
    expect(canSaveItem(editorFor(item({ ...nobody, source: 'read' }), { isNew: false }))).toBe(true);
  });

  it('a saved item has been checked', () => {
    expect(savedItem(editorFor(item({ amount: 500, unsure: true }), { isNew: false })).unsure).toBe(false);
  });
});
