import { plural } from '@lingui/core/macro';
import { useLingui } from '@lingui/react/macro';
import type { Member } from '@split-pay/shared';
import { Pressable, Text, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { Button } from '@/components/button';
import type { Named } from '@/features/groups/member-name';
import { useFormatters } from '@/i18n/use-formatters';
import { ChoiceChips } from './choice-chips';
import type { MemberMark } from './member-marks';
import { MemberStrip } from './member-strip';
import { PanelFrame } from './panel-frame';
import {
  canApply,
  memberTotals,
  readingMismatch,
  type ReceiptItem,
  type ReceiptSplit,
  unassignedAmount,
  type UnassignedRule,
} from './receipt-split';

/** Whom the next pressed item goes to, what everyone pays so far, and what happens with the rest. */
export function SplitPanel({
  split,
  members,
  marks,
  nameOf,
  activeMemberId,
  lastItem,
  payerMemberId,
  paidByMe,
  unplaced,
  onPickMember,
  onEditItem,
  onEditTotal,
  onChangeUnassigned,
  onDone,
}: {
  split: ReceiptSplit;
  members: readonly Named<Member>[];
  marks: ReadonlyMap<string, MemberMark>;
  nameOf: (memberId: string) => string;
  activeMemberId: string;
  /** The read item pressed last, offered for correction. */
  lastItem: ReceiptItem | undefined;
  payerMemberId: string | null;
  paidByMe: boolean;
  /** Read items that only the list shows, because the reading gave no place for them. */
  unplaced: number;
  onPickMember: (memberId: string) => void;
  onEditItem: (item: ReceiptItem) => void;
  onEditTotal: () => void;
  onChangeUnassigned: (rule: UnassignedRule) => void;
  onDone: () => void;
}) {
  const { t } = useLingui();
  const format = useFormatters();
  const money = (amount: number) => format.amount(amount, split.currency);
  const totals = memberTotals(split, payerMemberId ?? '');
  const unassigned = unassignedAmount(split);
  const payerName = payerMemberId === null ? '' : nameOf(payerMemberId);

  const unassignedEffect = (amount: number) => {
    if (split.unassigned === 'payer') return paidByMe ? t`Twój koszt` : t`Koszt: ${payerName}`;
    return t`po ${money(Math.round(amount / split.sharedBy.length))} na osobę`;
  };

  return (
    <PanelFrame actions={<Button label={t`Gotowe`} onPress={onDone} disabled={!canApply(split)} />}>
      {unplaced > 0 ? <Text style={styles.detail}>{t`${plural(unplaced, {
                one: '# pozycja jest tylko na liście: odczyt nie wskazał jej miejsca.',
                few: '# pozycje są tylko na liście: odczyt nie wskazał ich miejsca.',
                many: '# pozycji jest tylko na liście: odczyt nie wskazał ich miejsca.',
                other: '# pozycji jest tylko na liście: odczyt nie wskazał ich miejsca.',
              })}`}</Text> : null}
      <SplitNotice split={split} lastItem={lastItem} onEditItem={onEditItem} onEditTotal={onEditTotal} />
      <MemberStrip
        label={t`Komu przypisujesz kwoty?`}
        role="radio"
        members={members.map((member) => ({
          id: member.id,
          name: nameOf(member.id),
          mark: marks.get(member.id),
          amount: money(totals.get(member.id) ?? 0),
          selected: member.id === activeMemberId,
        }))}
        onPress={onPickMember}
      />
      {unassigned !== null && unassigned > 0 ? (
        <View style={styles.unassigned}>
          <Text style={styles.text}>
            {t`Nieprzypisane ${money(unassigned)}`}
            <Text style={styles.hint}> · {unassignedEffect(unassigned)}</Text>
          </Text>
          {payerMemberId === null ? null : (
            <ChoiceChips<UnassignedRule>
              label={t`Kto pokrywa nieprzypisaną część?`}
              options={[
                { value: 'sharedEvenly', label: t`Podziel po równo` },
                { value: 'payer', label: paidByMe ? t`Biorę na siebie` : t`Pokrywa ${payerName}` },
              ]}
              selected={split.unassigned}
              onSelect={onChangeUnassigned}
            />
          )}
        </View>
      ) : null}
      {unassigned !== null && unassigned < 0 ? (
        <Text style={styles.error}>{t`Kwoty przekraczają sumę paragonu o ${money(-unassigned)}.`}</Text>
      ) : null}
    </PanelFrame>
  );
}

/** The one thing worth saying now: a missing total, a reading that doesn't add up, or what was just pressed. */
function SplitNotice({
  split,
  lastItem,
  onEditItem,
  onEditTotal,
}: {
  split: ReceiptSplit;
  lastItem: ReceiptItem | undefined;
  onEditItem: (item: ReceiptItem) => void;
  onEditTotal: () => void;
}) {
  const { t } = useLingui();
  const format = useFormatters();
  const money = (amount: number) => format.amount(amount, split.currency);
  const mismatch = readingMismatch(split);
  const unsure = split.items.find((item) => item.unsure);

  if (split.total === null) {
    return <Notice text={t`Podaj sumę paragonu.`} action={{ label: t`Wpisz sumę`, onPress: onEditTotal }} />;
  }
  if (mismatch) {
    return (
      <Notice
        warning
        text={t`Pozycje dają ${money(mismatch.itemsSum)}, a suma to ${money(mismatch.total)}.`}
        action={
          unsure
            ? { label: t`Sprawdź`, onPress: () => onEditItem(unsure) }
            : { label: t`Zmień sumę`, onPress: onEditTotal }
        }
      />
    );
  }
  if (lastItem) {
    const name = lastItem.name ?? t`Kwota na paragonie`;
    return (
      <Notice
        text={`${name}, ${money(lastItem.amount)}`}
        action={{ label: t`Popraw`, onPress: () => onEditItem(lastItem) }}
      />
    );
  }
  if (split.items.some((item) => item.source === 'read')) {
    return <Notice text={t`Suma się zgadza, ale odczyt może się mylić. Sprawdź kwoty i przypisz je do osób.`} />;
  }
  return <Notice text={t`Wybierz osobę i stuknij w zdjęcie obok kwoty.`} />;
}

function Notice({
  text,
  warning = false,
  action,
}: {
  text: string;
  warning?: boolean;
  action?: { label: string; onPress: () => void };
}) {
  return (
    <View style={styles.notice}>
      <Text style={[styles.noticeText, warning && styles.error]}>{text}</Text>
      {action ? (
        <Pressable
          accessibilityRole="button"
          onPress={action.onPress}
          hitSlop={8}
          style={({ pressed }) => [styles.noticeAction, pressed && styles.pressed]}>
          <Text style={styles.noticeActionLabel}>{action.label}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  unassigned: {
    gap: theme.space(2),
  },
  text: {
    fontSize: theme.font.sizeMd,
    fontWeight: theme.font.weightBold,
    color: theme.colors.text,
  },
  hint: {
    fontSize: theme.font.sizeSm,
    fontWeight: '400',
    color: theme.colors.textMuted,
  },
  detail: {
    fontSize: theme.font.sizeSm,
    color: theme.colors.textMuted,
  },
  error: {
    fontSize: theme.font.sizeSm,
    color: theme.colors.negative,
  },
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space(3),
    minHeight: 32,
  },
  noticeText: {
    flex: 1,
    fontSize: theme.font.sizeSm,
    color: theme.colors.textMuted,
  },
  noticeAction: {
    minHeight: 32,
    justifyContent: 'center',
  },
  noticeActionLabel: {
    fontSize: theme.font.sizeSm,
    fontWeight: theme.font.weightBold,
    color: theme.colors.primary,
  },
  pressed: {
    opacity: 0.6,
  },
}));
