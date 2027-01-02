import type { MinorAmount } from '@split-pay/shared';
import { cleanAmountInput, parseAmountInput } from '../entries/amount-input';
import { itemMemberIds, itemShares, type ReceiptItem, withToggledMember } from './receipt-split';

/** The keys of the amount keypad. */
export type KeypadKey = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | 'separator' | 'delete';

const MAX_WHOLE_DIGITS = 7;

/** The typed text after a key press; anything that isn't an amount leaves it unchanged. */
export function afterKey(text: string, key: KeypadKey, digits: number, separator: string): string {
  if (key === 'delete') return text.slice(0, -1);
  const next = cleanAmountInput(text + (key === 'separator' ? separator : key), digits);
  const whole = next.split(separator)[0] ?? '';
  return whole.length > MAX_WHOLE_DIGITS ? text : next.replace(/^0+(?=\d)/, '');
}

/** What the keypad writes into: the item's amount, or one member's part of it. */
export type EditedField = { kind: 'amount' } | { kind: 'member'; memberId: string };

/** An item while its editor is open. */
export interface ItemEditor {
  item: ReceiptItem;
  isNew: boolean;
  field: EditedField;
  /** Typed since the field was picked; `null` = nothing yet, so the first key replaces the old amount. */
  typed: string | null;
}

const amountField: EditedField = { kind: 'amount' };

export const editorFor = (item: ReceiptItem, { isNew }: { isNew: boolean }): ItemEditor => ({
  item,
  isNew,
  field: amountField,
  typed: null,
});

export const withField = (editor: ItemEditor, field: EditedField): ItemEditor => ({ ...editor, field, typed: null });

export function withItemAmount(editor: ItemEditor, amount: MinorAmount): ItemEditor {
  return { ...editor, item: { ...editor.item, amount }, field: amountField, typed: null };
}

export function withKey(editor: ItemEditor, key: KeypadKey, digits: number, separator: string): ItemEditor {
  const typed = afterKey(editor.typed ?? '', key, digits, separator);
  const amount = parseAmountInput(typed, digits) ?? 0;
  const { item, field } = editor;
  if (field.kind === 'amount' || item.assignment.kind === 'even') return { ...editor, typed, item: { ...item, amount } };
  const amounts = { ...item.assignment.amounts, [field.memberId]: amount };
  return { ...editor, typed, item: { ...item, assignment: { kind: 'amounts', amounts } } };
}

/** A member pressed: joins or leaves an even split, or gets the keypad when amounts differ. */
export function withPressedMember(editor: ItemEditor, memberId: string): ItemEditor {
  if (editor.item.assignment.kind === 'amounts') return withField(editor, { kind: 'member', memberId });
  return { ...editor, item: withToggledMember(editor.item, memberId) };
}

/** "Różne kwoty": starts from the even parts, with the keypad on the first member. */
export function withDifferentAmounts(editor: ItemEditor, firstMemberId: string): ItemEditor {
  const shares = itemShares(editor.item);
  const amounts = Object.fromEntries(shares.map((share) => [share.memberId, share.amount]));
  return withField(
    { ...editor, item: { ...editor.item, assignment: { kind: 'amounts', amounts } } },
    { kind: 'member', memberId: shares[0]?.memberId ?? firstMemberId },
  );
}

/** "Po równo": the members who had an amount share the item evenly. */
export function withEvenAmounts(editor: ItemEditor): ItemEditor {
  const memberIds = itemMemberIds(editor.item);
  return withField({ ...editor, item: { ...editor.item, assignment: { kind: 'even', memberIds } } }, amountField);
}

/** What is left of the item after the typed parts; negative = too much. Zero for an even split. */
export function editorRemainder({ item }: ItemEditor): MinorAmount {
  if (item.assignment.kind === 'even') return 0;
  return item.amount - itemShares(item).reduce((acc, share) => acc + share.amount, 0);
}

/** An amount is needed, its parts must fit in it, and a typed amount without anyone would change nothing. */
export function canSaveItem(editor: ItemEditor): boolean {
  if (editor.item.amount <= 0 || editorRemainder(editor) < 0) return false;
  return editor.item.source === 'read' || itemMemberIds(editor.item).length > 0;
}

/** The item to keep: checked by a person, so no longer unsure. */
export const savedItem = (editor: ItemEditor): ReceiptItem => ({ ...editor.item, unsure: false });

