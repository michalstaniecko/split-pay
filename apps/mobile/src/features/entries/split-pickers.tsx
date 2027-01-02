import { useLingui } from '@lingui/react/macro';
import type { Member, SplitMode } from '@split-pay/shared';
import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { Icon } from '@/components/icon';
import { TextInput } from '@/components/text-input';
import type { Named } from '@/features/groups/member-name';
import { useFormatters } from '@/i18n/use-formatters';
import { cleanAmountInput } from './amount-input';
import {
  buildPayers,
  buildSplit,
  cleanWeightInput,
  effectiveParticipants,
  type PayersForm,
  type SplitForm,
  toggleParticipant,
  withMultiplePayers,
} from './split-form';
import { useProblemMessage } from './split-problem-messages';
import { useEntryLabels } from './use-entry-labels';

const SPLIT_MODES: readonly SplitMode[] = ['equal', 'exact', 'shares', 'commonPlusPersonal'];

/**
 * Who paid, as the content of a `FormPanel`: one payer by default; "Kilka osób
 * płaciło" switches to amounts per member that must add up to the expense
 * amount (ADR-0004). For an income (#13) it picks the recipient(s).
 */
export function PayersPicker({
  members,
  myMemberId,
  payerMemberId,
  payers,
  amountText,
  amount,
  digits,
  currency,
  showErrors,
  onPickPayer,
  onChangePayers,
  income = false,
}: {
  members: readonly Named<Member>[];
  myMemberId: string | null;
  payerMemberId: string;
  payers: PayersForm;
  amountText: string;
  amount: number | null;
  digits: number;
  currency: string;
  showErrors: boolean;
  onPickPayer: (memberId: string) => void;
  onChangePayers: (payers: PayersForm) => void;
  /** Income (#13): the payers are its recipients. */
  income?: boolean;
}) {
  const { t } = useLingui();
  const { theme } = useUnistyles();
  const problemMessage = useProblemMessage(currency);
  const name = (m: Named<Member>) => (m.id === myMemberId ? t`Ty` : m.displayName);
  const result = buildPayers(payerMemberId, payers, { amount, digits });
  const message = payers.multiple && !result.ok ? problemMessage(result.problem) : null;
  const toggleLabel = income
    ? payers.multiple
      ? t`Jedna osoba otrzymała`
      : t`Kilka osób otrzymało`
    : payers.multiple
      ? t`Jedna osoba zapłaciła`
      : t`Kilka osób płaciło`;

  return (
    <View>
      {payers.multiple ? (
        members.map((m) => (
          <MemberLine key={m.id} name={name(m)}>
            <AmountInput
              label={name(m)}
              value={payers.amounts[m.id] ?? ''}
              suffix={currency}
              onChange={(text) =>
                onChangePayers({ ...payers, amounts: { ...payers.amounts, [m.id]: cleanAmountInput(text, digits) } })
              }
            />
          </MemberLine>
        ))
      ) : (
        <View accessibilityRole="radiogroup" accessibilityLabel={income ? t`Kto otrzymuje` : t`Kto zapłacił`}>
          {members.map((m) => {
            const selected = payerMemberId === m.id;
            return (
              <Pressable
                key={m.id}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                onPress={() => onPickPayer(m.id)}
                style={({ pressed }) => [styles.line, pressed && styles.pressed]}>
                <Text style={styles.name} numberOfLines={1}>
                  {name(m)}
                </Text>
                {selected ? <Icon name="Check" size={theme.font.sizeLg} color={theme.colors.primary} /> : null}
              </Pressable>
            );
          })}
        </View>
      )}
      {message ? <Text style={showErrors ? styles.error : styles.hint}>{message}</Text> : null}
      <Pressable
        accessibilityRole="switch"
        accessibilityState={{ checked: payers.multiple }}
        onPress={() =>
          onChangePayers(
            payers.multiple ? { ...payers, multiple: false } : withMultiplePayers(payers, payerMemberId, amountText),
          )
        }
        style={({ pressed }) => [styles.toggle, pressed && styles.pressed]}>
        <Text style={styles.toggleText}>{toggleLabel}</Text>
      </Pressable>
    </View>
  );
}

/**
 * How the amount is split, as the content of a `FormPanel`: the mode, then one
 * line per member with what the mode asks for and the live share (`resolveSplit`).
 */
export function SplitPicker({
  members,
  myMemberId,
  split,
  participantIds,
  amount,
  digits,
  currency,
  showErrors,
  onChange,
  onChangeParticipants,
}: {
  members: readonly Named<Member>[];
  myMemberId: string | null;
  split: SplitForm;
  /** Equal split / common part participants (the form's `participantIds`, empty = everyone). */
  participantIds: readonly string[];
  amount: number | null;
  digits: number;
  currency: string;
  showErrors: boolean;
  onChange: (split: SplitForm) => void;
  onChangeParticipants: (participantIds: string[]) => void;
}) {
  const { t } = useLingui();
  const labels = useEntryLabels();
  const format = useFormatters();
  const problemMessage = useProblemMessage(currency);
  const result = buildSplit(split, { amount, digits, members, participantIds });
  const message = result.ok ? null : problemMessage(result.problem);
  const participants = effectiveParticipants(participantIds, members);

  const memberLine = (m: Named<Member>) => {
    const name = m.id === myMemberId ? t`Ty` : m.displayName;
    const share = result.ok ? result.shares.find((s) => s.memberId === m.id) : undefined;
    const shareText = share ? format.amount(share.amount, currency) : '–';
    const participation = {
      name,
      checked: participants.includes(m.id),
      onToggle: () => onChangeParticipants(toggleParticipant(participantIds, m.id, members)),
    };
    switch (split.mode) {
      case 'equal':
        return (
          <ParticipantCheckbox key={m.id} {...participation}>
            <Share text={shareText} />
          </ParticipantCheckbox>
        );
      case 'exact':
        return (
          <MemberLine key={m.id} name={name}>
            <AmountInput
              label={name}
              value={split.exact[m.id] ?? ''}
              suffix={currency}
              onChange={(text) => onChange({ ...split, exact: { ...split.exact, [m.id]: cleanAmountInput(text, digits) } })}
            />
          </MemberLine>
        );
      case 'shares':
        return (
          <MemberLine key={m.id} name={name}>
            <AmountInput
              label={name}
              value={split.weights[m.id] ?? ''}
              suffix={t`udz.`}
              keyboardType="number-pad"
              onChange={(text) => onChange({ ...split, weights: { ...split.weights, [m.id]: cleanWeightInput(text) } })}
            />
            <Share text={shareText} />
          </MemberLine>
        );
      case 'commonPlusPersonal':
        return (
          <View key={m.id} style={styles.line}>
            <View style={styles.participant}>
              <ParticipantCheckbox {...participation} />
            </View>
            <AmountInput
              label={name}
              value={split.personal[m.id] ?? ''}
              suffix={currency}
              onChange={(text) =>
                onChange({ ...split, personal: { ...split.personal, [m.id]: cleanAmountInput(text, digits) } })
              }
            />
            <Share text={shareText} />
          </View>
        );
    }
  };

  return (
    <View>
      <View style={styles.modes} accessibilityRole="radiogroup" accessibilityLabel={t`Podział`}>
        {SPLIT_MODES.map((mode) => {
          const selected = split.mode === mode;
          return (
            <Pressable
              key={mode}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              onPress={() => onChange({ ...split, mode })}
              style={[styles.mode, selected && styles.modeSelected]}>
              <Text style={styles.modeLabel}>{labels.splitMode[mode]}</Text>
            </Pressable>
          );
        })}
      </View>
      {split.mode === 'commonPlusPersonal' ? (
        <Text style={styles.hint}>{t`Wpisz pozycje osobiste. Zaznaczone osoby dzielą resztę po równo.`}</Text>
      ) : null}
      {members.map(memberLine)}
      {message ? <Text style={showErrors ? styles.error : styles.hint}>{message}</Text> : null}
    </View>
  );
}

function MemberLine({ name, children }: { name: string; children: ReactNode }) {
  return (
    <View style={styles.line}>
      <Text style={styles.name} numberOfLines={1}>
        {name}
      </Text>
      {children}
    </View>
  );
}

function ParticipantCheckbox({
  name,
  checked,
  onToggle,
  children,
}: {
  name: string;
  checked: boolean;
  onToggle: () => void;
  children?: ReactNode;
}) {
  const { theme } = useUnistyles();
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      onPress={onToggle}
      style={({ pressed }) => [styles.line, pressed && styles.pressed]}>
      <View style={[styles.box, checked && styles.boxChecked]}>
        {checked ? <Icon name="Check" size={theme.font.sizeSm} color={theme.colors.onPrimary} /> : null}
      </View>
      <Text style={styles.name} numberOfLines={1}>
        {name}
      </Text>
      {children}
    </Pressable>
  );
}

function Share({ text }: { text: string }) {
  return (
    <View style={styles.share}>
      <Text style={styles.shareText}>{text}</Text>
    </View>
  );
}

function AmountInput({
  label,
  value,
  suffix,
  keyboardType = 'decimal-pad',
  onChange,
}: {
  label: string;
  value: string;
  suffix: string;
  keyboardType?: 'decimal-pad' | 'number-pad';
  onChange: (text: string) => void;
}) {
  const { theme } = useUnistyles();
  return (
    <View style={styles.amount}>
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder="0"
        accessibilityLabel={`${label}, ${suffix}`}
        placeholderTextColor={theme.colors.textMuted}
        keyboardType={keyboardType}
        style={styles.amountInput}
      />
      <Text style={styles.suffix}>{suffix}</Text>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space(2),
    minHeight: 48,
  },
  name: {
    flex: 1,
    fontSize: theme.font.sizeMd,
    color: theme.colors.text,
  },
  participant: {
    flex: 1,
  },
  box: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.sm / 2,
    borderWidth: 2,
    borderColor: theme.colors.textMuted,
  },
  boxChecked: {
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.primary,
  },
  share: {
    minWidth: 76,
    alignItems: 'flex-end',
  },
  shareText: {
    fontSize: theme.font.sizeMd,
    fontWeight: theme.font.weightBold,
    color: theme.colors.text,
  },
  amount: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space(1),
    minHeight: 40,
    paddingHorizontal: theme.space(2),
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.background,
  },
  amountInput: {
    width: 64,
    paddingVertical: theme.space(2),
    fontSize: theme.font.sizeMd,
    color: theme.colors.text,
  },
  suffix: {
    fontSize: theme.font.sizeSm,
    color: theme.colors.textMuted,
  },
  modes: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.space(2),
    paddingBottom: theme.space(2),
  },
  mode: {
    flexGrow: 1,
    flexBasis: '45%',
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.space(2),
    borderRadius: theme.radius.md,
    borderWidth: 2,
    borderColor: theme.colors.border,
  },
  modeSelected: {
    borderColor: theme.colors.primary,
  },
  modeLabel: {
    fontSize: theme.font.sizeSm,
    color: theme.colors.text,
    textAlign: 'center',
  },
  toggle: {
    alignSelf: 'flex-start',
    minHeight: 44,
    justifyContent: 'center',
  },
  toggleText: {
    fontSize: theme.font.sizeMd,
    color: theme.colors.primary,
  },
  hint: {
    paddingVertical: theme.space(1),
    fontSize: theme.font.sizeSm,
    color: theme.colors.textMuted,
  },
  error: {
    paddingVertical: theme.space(1),
    fontSize: theme.font.sizeSm,
    color: theme.colors.negative,
  },
  pressed: {
    opacity: 0.6,
  },
}));
