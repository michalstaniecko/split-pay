import { plural } from '@lingui/core/macro';
import { useLingui } from '@lingui/react/macro';
import type { Member } from '@split-pay/shared';
import { ListRow } from '@/components/list-row';
import type { Named } from '@/features/groups/member-name';
import { useFormatters } from '@/i18n/use-formatters';
import { buildPayers, buildSplit, type PayersForm, type SplitForm } from './split-form';
import { useShortProblemMessage } from './split-problem-messages';
import { useEntryLabels } from './use-entry-labels';

interface AmountContext {
  members: readonly Named<Member>[];
  myMemberId: string | null;
  amount: number | null;
  digits: number;
  currency: string;
}

/** Who paid (or received an income), as a row of the expense form that says what doesn't add up. */
export function PayersRow({
  members,
  myMemberId,
  amount,
  digits,
  currency,
  payerMemberId,
  payers,
  income,
  error,
  onPress,
}: AmountContext & {
  payerMemberId: string;
  payers: PayersForm;
  income: boolean;
  /** The form could not be saved because of the payer. */
  error: string | null;
  onPress: () => void;
}) {
  const { t } = useLingui();
  const shortProblem = useShortProblemMessage(currency);
  const names = (ids: readonly string[]) =>
    members.filter((m) => ids.includes(m.id)).map((m) => (m.id === myMemberId ? t`Ty` : m.displayName));
  const result = buildPayers(payerMemberId, payers, { amount, digits });
  const problem = error ?? (payers.multiple && !result.ok ? shortProblem(result.problem) : null);
  const label = income ? t`Kto otrzymuje` : t`Kto zapłacił`;

  if (!payers.multiple) {
    const payer = names([payerMemberId])[0] ?? t`Wybierz`;
    return <ListRow kind="link" label={label} value={payer} hint={problem ?? undefined} hintIsProblem onPress={onPress} />;
  }
  const payerNames = result.ok ? names(result.payers.map((p) => p.memberId)) : [];
  return (
    <ListRow
      kind="link"
      label={label}
      value={t`Kilka osób`}
      hint={problem ?? (payerNames.join(', ') || undefined)}
      hintIsProblem={problem !== null}
      onPress={onPress}
    />
  );
}

/** How the amount is split, as a row of the expense form: the mode, how many people and my share. */
export function SplitRow({
  members,
  myMemberId,
  amount,
  digits,
  currency,
  split,
  participantIds,
  onPress,
}: AmountContext & {
  split: SplitForm;
  participantIds: readonly string[];
  onPress: () => void;
}) {
  const { t } = useLingui();
  const format = useFormatters();
  const labels = useEntryLabels();
  const shortProblem = useShortProblemMessage(currency);
  const result = buildSplit(split, { amount, digits, members, participantIds });

  const sharesSummary = (shares: readonly { memberId: string; amount: number }[]) => {
    const count = shares.length;
    const people = t`${plural(count, { one: '# osoba', few: '# osoby', many: '# osób', other: '# osoby' })}`;
    const mine = shares.find((share) => share.memberId === myMemberId);
    if (!mine) return people;
    const share = format.amount(mine.amount, currency);
    return t`${people} · Twój udział ${share}`;
  };

  return (
    <ListRow
      kind="link"
      label={t`Podział`}
      value={labels.splitMode[split.mode]}
      hint={(result.ok ? sharesSummary(result.shares) : shortProblem(result.problem)) ?? undefined}
      hintIsProblem={!result.ok}
      onPress={onPress}
    />
  );
}
