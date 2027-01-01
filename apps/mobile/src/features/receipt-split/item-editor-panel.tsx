import { useLingui } from '@lingui/react/macro';
import { type Member, minorUnitDigits } from '@split-pay/shared';
import { Pressable, Text, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import type { Named } from '@/features/groups/member-name';
import { decimalSeparator } from '@/i18n/locale';
import { useLocale } from '@/i18n/locale-provider';
import { useFormatters } from '@/i18n/use-formatters';
import { AmountField } from './amount-field';
import { AmountKeypad } from './amount-keypad';
import { ChoiceChips } from './choice-chips';
import { EditorActions } from './editor-actions';
import {
  canSaveItem,
  editorRemainder,
  type ItemEditor,
  savedItem,
  withDifferentAmounts,
  withEvenAmounts,
  withField,
  withItemAmount,
  withKey,
  withPressedMember,
} from './item-editor';
import type { MemberMark } from './member-marks';
import { MemberStrip } from './member-strip';
import { PanelFrame } from './panel-frame';
import { itemMemberIds, itemShares, type ReceiptItem, type ReceiptSplit, suggestedAmount } from './receipt-split';

/** One amount from the receipt: how much, who shares it, evenly or in different amounts. */
export function ItemEditorPanel({
  editor,
  split,
  members,
  marks,
  nameOf,
  onChange,
  onSave,
  onRemove,
  onCancel,
}: {
  editor: ItemEditor;
  split: ReceiptSplit;
  members: readonly Named<Member>[];
  marks: ReadonlyMap<string, MemberMark>;
  nameOf: (memberId: string) => string;
  onChange: (editor: ItemEditor) => void;
  onSave: (item: ReceiptItem) => void;
  onRemove: () => void;
  onCancel: () => void;
}) {
  const { t } = useLingui();
  const format = useFormatters();
  const { locale } = useLocale();
  const { item, field } = editor;
  const digits = minorUnitDigits(split.currency);
  const separator = decimalSeparator(locale);
  const money = (amount: number) => format.amount(amount, split.currency);
  const shares = new Map(itemShares(item).map((share) => [share.memberId, share.amount]));
  const sharedBy = itemMemberIds(item);
  const evenly = item.assignment.kind === 'even';
  const storedItem = split.items.find((other) => other.id === item.id);
  const suggestion = storedItem ? suggestedAmount(split, storedItem) : null;
  const remainder = editorRemainder(editor);

  const hint = () => {
    if (remainder < 0) return t`Za dużo o ${money(-remainder)}.`;
    if (remainder > 0) return t`Zostaje nieprzypisane: ${money(remainder)}`;
    if (sharedBy.length > 0) return null;
    return item.source === 'read' ? t`Bez wyboru osoby kwota zostaje nieprzypisana.` : t`Wybierz, czyja to kwota.`;
  };
  const message = hint();

  return (
    <PanelFrame
      actions={
        <EditorActions onCancel={onCancel} onSave={() => onSave(savedItem(editor))} canSave={canSaveItem(editor)} />
      }>
      <AmountField
        title={item.name ?? t`Kwota na paragonie`}
        amount={money(item.amount)}
        active={field.kind === 'amount'}
        onPress={() => onChange(withField(editor, { kind: 'amount' }))}
        suggestions={
          suggestion === null || suggestion === item.amount
            ? []
            : [
                {
                  label: t`Zmień na ${money(suggestion)}, wtedy suma się zgadza`,
                  onPress: () => onChange(withItemAmount(editor, suggestion)),
                },
              ]
        }
      />
      <MemberStrip
        label={t`Czyja to kwota?`}
        role={evenly ? 'checkbox' : 'radio'}
        members={members.map((member) => {
          const share = shares.get(member.id);
          return {
            id: member.id,
            name: nameOf(member.id),
            mark: marks.get(member.id),
            amount: share === undefined ? '–' : money(share),
            selected: field.kind === 'member' ? field.memberId === member.id : evenly && sharedBy.includes(member.id),
          };
        })}
        onPress={(memberId) => onChange(withPressedMember(editor, memberId))}
      />
      <View style={styles.options}>
        <ChoiceChips
          label={t`Podział kwoty`}
          options={[
            { value: 'even', label: t`Po równo` },
            { value: 'amounts', label: t`Różne kwoty` },
          ]}
          selected={item.assignment.kind}
          onSelect={(kind) => {
            if (kind === item.assignment.kind) return;
            onChange(kind === 'even' ? withEvenAmounts(editor) : withDifferentAmounts(editor, members[0]?.id ?? ''));
          }}
        />
        {editor.isNew ? null : (
          <Pressable
            accessibilityRole="button"
            onPress={onRemove}
            hitSlop={8}
            style={({ pressed }) => [styles.remove, pressed && styles.pressed]}>
            <Text style={styles.removeLabel}>{t`Usuń`}</Text>
          </Pressable>
        )}
      </View>
      {message ? <Text style={remainder < 0 ? styles.error : styles.hint}>{message}</Text> : null}
      <AmountKeypad separator={separator} onKey={(key) => onChange(withKey(editor, key, digits, separator))} />
    </PanelFrame>
  );
}

const styles = StyleSheet.create((theme) => ({
  options: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.space(2),
  },
  remove: {
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: theme.space(2),
  },
  removeLabel: {
    fontSize: theme.font.sizeSm,
    fontWeight: theme.font.weightBold,
    color: theme.colors.negative,
  },
  pressed: {
    opacity: 0.6,
  },
  hint: {
    fontSize: theme.font.sizeSm,
    color: theme.colors.textMuted,
  },
  error: {
    fontSize: theme.font.sizeSm,
    color: theme.colors.negative,
  },
}));
