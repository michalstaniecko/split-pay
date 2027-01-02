import { useLingui } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { ActivityIndicator, Text, View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { Button } from '@/components/button';
import { useFormatters } from '@/i18n/use-formatters';
import { aiUsageQuery, type CheckSums, type UsageSums } from './ai-usage-query';

/**
 * What AI uses at the provider: receipt readings (ADR-0036) against the daily limits, and by day,
 * model and account; receipt checks (ADR-0038), which have no limit, in total.
 */
export function AiUsageSection() {
  const { t } = useLingui();
  const { theme } = useUnistyles();
  const format = useFormatters();
  const { data: usage, isPending, isError, refetch } = useQuery(aiUsageQuery());

  return (
    <>
      {isPending ? <ActivityIndicator color={theme.colors.primary} /> : null}
      {isError ? (
        <View style={styles.card}>
          <Text style={styles.error}>{t`Nie udało się wczytać zużycia AI.`}</Text>
          <Button variant="secondary" label={t`Spróbuj ponownie`} onPress={() => void refetch()} />
        </View>
      ) : null}
      {usage ? (
        <>
          <View style={styles.card}>
            {usage.enabled ? null : <Text style={styles.error}>{t`Odczyt paragonów jest wyłączony na tym serwerze.`}</Text>}
            <UsageRow title={t`Ostatnie 24 godziny`} sums={usage.last24Hours} />
            <Text style={usage.last24Hours.readings >= usage.limits.total ? styles.error : styles.muted}>
              {t`Limit na 24 godziny: ${format.count(usage.limits.total)} łącznie, ${format.count(usage.limits.perAccount)} na konto`}
            </Text>
            <UsageRow title={t`Ostatnie 30 dni`} sums={usage.last30Days} />
          </View>
          <View style={styles.card}>
            <Text style={styles.heading}>{t`Sprawdzanie, czy zdjęcie to paragon`}</Text>
            {usage.receiptChecks.enabled ? null : (
              <Text style={styles.error}>{t`Sprawdzanie zdjęć jest wyłączone na tym serwerze.`}</Text>
            )}
            <ChecksRow title={t`Ostatnie 24 godziny`} sums={usage.receiptChecks.last24Hours} />
            <ChecksRow title={t`Ostatnie 30 dni`} sums={usage.receiptChecks.last30Days} />
          </View>
          <UsageCard title={t`Według dni (UTC)`} rows={usage.days.map((day) => ({ ...day, name: format.date(day.date) }))} />
          <UsageCard title={t`Według modeli`} rows={usage.models.map((model) => ({ ...model, name: model.model ?? '' }))} />
          <UsageCard
            title={t`Konta z największą liczbą odczytów`}
            rows={usage.accounts.map((account) => ({ ...account, name: account.email }))}
          />
        </>
      ) : null}
    </>
  );
}

function UsageCard({ title, rows }: { title: string; rows: (UsageSums & { name: string })[] }) {
  if (rows.length === 0) return null;
  return (
    <View style={styles.card}>
      <Text style={styles.heading}>{title}</Text>
      {rows.map((row) => (
        <UsageRow key={row.name} title={row.name} sums={row} />
      ))}
    </View>
  );
}

function ChecksRow({ title, sums }: { title: string; sums: CheckSums }) {
  const { t } = useLingui();
  const format = useFormatters();
  const flagged = sums.flagged > 0 ? t`do moderatora: ${format.count(sums.flagged)}` : null;
  const failed = sums.failed > 0 ? t`nieudane: ${format.count(sums.failed)}` : null;
  return (
    <View>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.text}>
        {[t`Sprawdzone zdjęcia: ${format.count(sums.checks)}`, flagged, failed].filter(Boolean).join(' · ')}
      </Text>
      <Text style={styles.muted}>
        {t`Tokeny: ${format.count(sums.inputTokens)} wejściowych, ${format.count(sums.outputTokens)} wyjściowych`}
      </Text>
    </View>
  );
}

function UsageRow({ title, sums }: { title: string; sums: UsageSums }) {
  const { t } = useLingui();
  const format = useFormatters();
  const failed = sums.failed > 0 ? t`nieudane: ${format.count(sums.failed)}` : null;
  return (
    <View>
      <Text style={styles.title} selectable>
        {title}
      </Text>
      <Text style={styles.text}>
        {[t`Odczyty: ${format.count(sums.readings)}`, failed].filter(Boolean).join(' · ')}
      </Text>
      <Text style={styles.muted}>
        {t`Tokeny: ${format.count(sums.inputTokens)} wejściowych, ${format.count(sums.outputTokens)} wyjściowych`}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  heading: {
    fontSize: theme.font.sizeSm,
    fontWeight: theme.font.weightBold,
    color: theme.colors.textMuted,
  },
  card: {
    gap: theme.space(2),
    padding: theme.space(3),
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  title: {
    fontSize: theme.font.sizeMd,
    fontWeight: theme.font.weightBold,
    color: theme.colors.text,
  },
  text: {
    fontSize: theme.font.sizeMd,
    color: theme.colors.text,
  },
  muted: {
    fontSize: theme.font.sizeSm,
    color: theme.colors.textMuted,
  },
  error: {
    fontSize: theme.font.sizeSm,
    color: theme.colors.negative,
  },
}));
