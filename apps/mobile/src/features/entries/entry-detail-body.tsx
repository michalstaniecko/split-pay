import { useLingui } from '@lingui/react/macro';
import {
  convert,
  type Entry,
  isRedacted,
  type Expense,
  linkedExpenseOf,
  paidBackStatus,
  type ParticipantPaidBack,
  resolveSplit,
} from '@split-pay/shared';
import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { Section } from '@/components/section';
import { RemovedAfterReportNotice } from '@/features/moderation/removed-after-report-notice';
import { formatRate } from '@/features/rates/rate-format';
import { useLocale } from '@/i18n/locale-provider';
import { useFormatters } from '@/i18n/use-formatters';
import { CategoryIcon } from './category-icon-view';
import { useEntryLabels } from './use-entry-labels';

/**
 * The entry detail's content: heading, amount (with the base amount and the
 * frozen rate for a foreign currency), date, payers / recipients and shares —
 * or from / to for a settlement. Data in, no fetching — the signed-in entry
 * sheet and the view-only web (#19) add their own footer (author, history
 * link, "Edytuj"…). Rendered as siblings, to sit in the caller's ScrollView.
 * With the group's `entries`, an expense shows each participant's paid-back
 * status and a settlement the expense it pays back (ADR-0025);
 * `onMarkPaidBack` adds "Oznacz jako zwrócone" to shares with something left.
 */
export function EntryDetailBody({
  entry,
  baseCurrency,
  memberName,
  receiptPhoto,
  entries,
  onMarkPaidBack,
}: {
  entry: Entry;
  baseCurrency: string;
  memberName: (memberId: string) => string;
  /** Shown under the shares of an expense or income (the app's receipt photo). */
  receiptPhoto?: ReactNode;
  /** The group's live entries: paid-back statuses and a settlement's expense. */
  entries?: readonly Entry[];
  /** "Oznacz jako zwrócone" for a participant; absent = read-only (the web, an archived group). */
  onMarkPaidBack?: (memberId: string) => void;
}) {
  const { t } = useLingui();
  const { theme } = useUnistyles();
  const labels = useEntryLabels();
  const format = useFormatters();
  const amount = (minor: number) => format.amount(minor, entry.currency);
  const currencyRows = <CurrencyRows entry={entry} baseCurrency={baseCurrency} />;

  return entry.kind === 'settlement' ? (
    <>
      <View style={styles.headingRow}>
        <CategoryIcon category="settlement" size={theme.font.sizeLg} />
        <Text style={styles.heading}>{t`Spłata`}</Text>
      </View>
      <Row label={t`Kwota`}>{amount(entry.amount)}</Row>
      {currencyRows}
      <Row label={t`Data`}>{format.date(entry.date)}</Row>
      <Row label={t`Od`}>{memberName(entry.from)}</Row>
      <Row label={t`Do`}>{memberName(entry.to)}</Row>
      {entries ? <LinkedExpenseRow expense={linkedExpenseOf(entry, entries)} /> : null}
    </>
  ) : (
    <>
      <View style={styles.headingRow}>
        <CategoryIcon category={entry.category} size={theme.font.sizeLg} />
        <Text style={styles.heading}>{entry.title}</Text>
      </View>
      {isRedacted(entry.title) ? <RemovedAfterReportNotice /> : null}
      <Text style={styles.amount}>{amount(entry.amount)}</Text>
      {currencyRows}
      <Row label={t`Kategoria`}>{labels.category[entry.category]}</Row>
      <Row label={t`Data`}>{format.date(entry.date)}</Row>
      <Section variant="plain" title={entry.kind === 'expense' ? t`Kto zapłacił` : t`Kto otrzymuje`}>
        {(entry.kind === 'expense' ? entry.payers : entry.recipients).map((h) => (
          <Row key={h.memberId} label={memberName(h.memberId)}>
            {amount(h.amount)}
          </Row>
        ))}
      </Section>
      <Section variant="plain" title={t`Udziały · ${labels.splitMode[entry.split.mode]}`}>
        {resolveSplit(entry.split, entry.amount).map((share) => (
          <Row key={share.memberId} label={memberName(share.memberId)}>
            {amount(share.amount)}
          </Row>
        ))}
      </Section>
      {entry.kind === 'expense' && entries ? (
        <PaidBackSection
          expense={entry}
          entries={entries}
          baseCurrency={baseCurrency}
          memberName={memberName}
          onMarkPaidBack={onMarkPaidBack}
        />
      ) : null}
      {receiptPhoto}
    </>
  );
}

/**
 * "Zwroty": each participant's paid-back status (payers have none, ADR-0025)
 * in the base currency, and "Oznacz jako zwrócone" while something is left.
 */
function PaidBackSection({
  expense,
  entries,
  baseCurrency,
  memberName,
  onMarkPaidBack,
}: {
  expense: Expense;
  entries: readonly Entry[];
  baseCurrency: string;
  memberName: (memberId: string) => string;
  onMarkPaidBack?: (memberId: string) => void;
}) {
  const { t } = useLingui();
  const format = useFormatters();
  const statuses = paidBackStatus(expense, entries, baseCurrency);
  if (statuses.length === 0) return null;
  const money = (minor: number) => format.amount(minor, baseCurrency);
  const describe = (p: ParticipantPaidBack) => {
    const left = money(p.remaining);
    const over = money(p.overpaid);
    if (p.status === 'owes') return t`Do zwrotu`;
    if (p.status === 'partly') return t`Częściowo zwrócone · zostało ${left}`;
    return p.overpaid > 0 ? t`Zwrócone · nadpłata ${over}` : t`Zwrócone`;
  };
  return (
    <Section variant="plain" title={t`Zwroty`}>
      {statuses.map((p) => {
        const name = memberName(p.memberId);
        return (
          <View key={p.memberId} style={styles.paidBack}>
            <Row label={name}>
              <Text style={p.status === 'paid' ? styles.paid : styles.owes}>{describe(p)}</Text>
            </Row>
            {onMarkPaidBack && p.remaining > 0 ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t`Oznacz jako zwrócone: ${name}`}
                onPress={() => onMarkPaidBack(p.memberId)}
                style={({ pressed }) => [styles.markButton, pressed && styles.pressed]}>
                <Text style={styles.markLabel}>{t`Oznacz jako zwrócone`}</Text>
              </Pressable>
            ) : null}
          </View>
        );
      })}
    </Section>
  );
}

/** "Za co": the expense a settlement pays back, or that it was deleted (ADR-0025). */
function LinkedExpenseRow({ expense }: { expense: Expense | 'deleted' | null }) {
  const { t } = useLingui();
  if (expense === null) return null;
  return <Row label={t`Za co`}>{expense === 'deleted' ? t`usunięty wydatek` : expense.title}</Row>;
}

/** A foreign-currency entry: the amount in the base currency and the frozen rate ("1 EUR = 4,3215 PLN"). */
function CurrencyRows({ entry, baseCurrency }: { entry: Entry; baseCurrency: string }) {
  const { t } = useLingui();
  const format = useFormatters();
  const { locale } = useLocale();
  if (entry.currency === baseCurrency) return null;
  const base = convert(entry.amount, entry.rateToBase, entry.currency, baseCurrency);
  const rate = `1 ${entry.currency} = ${formatRate(entry.rateToBase, locale)} ${baseCurrency}`;
  return (
    <>
      <Row label={t`W walucie bazowej`}>≈ {format.amount(base, baseCurrency)}</Row>
      <Row label={t`Kurs`}>{rate}</Row>
    </>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={styles.row} accessible>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{children}</Text>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  headingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space(2),
  },
  heading: {
    flexShrink: 1,
    fontSize: theme.font.sizeLg,
    fontWeight: theme.font.weightBold,
    color: theme.colors.text,
  },
  amount: {
    fontSize: theme.font.sizeXl,
    fontWeight: theme.font.weightBold,
    color: theme.colors.text,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: theme.space(3),
  },
  label: {
    flexShrink: 1,
    fontSize: theme.font.sizeMd,
    color: theme.colors.textMuted,
  },
  value: {
    fontSize: theme.font.sizeMd,
    color: theme.colors.text,
  },
  paidBack: {
    gap: theme.space(1),
  },
  paid: {
    color: theme.colors.positive,
  },
  owes: {
    color: theme.colors.text,
  },
  markButton: {
    alignSelf: 'flex-end',
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: theme.space(3),
    borderRadius: theme.radius.pill,
    borderWidth: 1,
    borderColor: theme.colors.primary,
  },
  markLabel: {
    fontSize: theme.font.sizeSm,
    fontWeight: theme.font.weightBold,
    color: theme.colors.primary,
  },
  pressed: {
    opacity: 0.6,
  },
}));
