import { plural } from '@lingui/core/macro';
import { useLingui } from '@lingui/react/macro';
import { router } from 'expo-router';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { Button } from '@/components/button';
import { Icon } from '@/components/icon';
import { ListGroup } from '@/components/list-group';
import { NetAmounts } from '@/features/people/net-amounts';
import { type CurrencyTotal, type PeopleView, peopleTotals, type PersonView } from '@/features/people/people';
import { PeopleGate } from '@/features/people/people-gate';
import { useRefreshPeople } from '@/features/people/people-query';
import { personLabel } from '@/features/people/person-label';
import { MemberAvatar } from '@/features/photos/member-avatar';
import { useFormatters } from '@/i18n/use-formatters';
import { usePullToRefresh } from '@/lib/use-pull-to-refresh';
import { useRefreshOnFocus } from '@/lib/use-refresh-on-focus';

/** "Osoby" (ADR-0035): pinned people with their balances, and the totals over them. */
export default function PeopleScreen() {
  useRefreshOnFocus(useRefreshPeople());
  return <PeopleGate>{(people) => <PeopleList people={people} />}</PeopleGate>;
}

function PeopleList({ people: { pinned } }: { people: PeopleView }) {
  const { t } = useLingui();
  const { theme } = useUnistyles();
  const pull = usePullToRefresh(useRefreshPeople());
  const totals = peopleTotals(pinned);
  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={pull.refreshing} onRefresh={pull.onRefresh} tintColor={theme.colors.primary} />
      }>
      {pinned.length > 0 ? (
        <>
          <View style={styles.totals}>
            <Total label={t`Należy ci się`} totals={totals.owedToMe} tone="positive" />
            <Total label={t`Do oddania`} totals={totals.owedByMe} tone="negative" />
          </View>
          <ListGroup>
            {pinned.map((person) => (
              <PersonRow key={person.userId} person={person} />
            ))}
          </ListGroup>
        </>
      ) : (
        <View style={styles.empty}>
          <Text style={styles.name}>{t`Nie masz jeszcze przypiętych osób.`}</Text>
          <Text style={styles.muted}>{t`Zobacz jedno saldo z kimś, z kim dzielisz kilka grup.`}</Text>
        </View>
      )}
      <Button variant="secondary" label={t`Przypnij osobę`} onPress={() => router.push('/people/pin')} />
      <Text style={styles.muted}>
        {t`Przypięte osoby widzisz tylko ty. Nikt nie dostaje powiadomienia ani zaproszenia.`}
      </Text>
    </ScrollView>
  );
}

function Total({ label, totals, tone }: { label: string; totals: CurrencyTotal[]; tone: 'positive' | 'negative' }) {
  const { t } = useLingui();
  const format = useFormatters();
  return (
    <View style={styles.total}>
      <Text style={styles.totalLabel}>{label}</Text>
      {totals.length === 0 ? (
        <Text style={styles.nothing}>{t`nic`}</Text>
      ) : (
        totals.map(({ currency, amount }) => (
          <Text key={currency} style={[styles.totalAmount, styles[tone]]}>
            {format.amount(amount, currency)}
          </Text>
        ))
      )}
    </View>
  );
}

function PersonRow({ person }: { person: PersonView }) {
  const { theme } = useUnistyles();
  const format = useFormatters();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={personLabel(person, format.spokenAmount)}
      onPress={() => router.push({ pathname: '/people/[userId]', params: { userId: person.userId } })}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      <MemberAvatar name={person.name} url={person.avatarUrl} size={40} />
      <View style={styles.rowText}>
        <Text style={styles.name} numberOfLines={1}>
          {person.name}
        </Text>
        <Text style={styles.hint}>
          {plural(person.groups.length, {
            one: '# wspólna grupa',
            few: '# wspólne grupy',
            many: '# wspólnych grup',
            other: '# wspólnej grupy',
          })}
        </Text>
      </View>
      <NetAmounts person={person} />
      <Icon name="ChevronRight" color={theme.colors.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create((theme) => ({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  content: {
    gap: theme.space(3),
    padding: theme.space(4),
    paddingBottom: theme.space(10),
  },
  empty: {
    alignItems: 'center',
    gap: theme.space(1),
    paddingVertical: theme.space(6),
  },
  totals: {
    flexDirection: 'row',
    gap: theme.space(3),
  },
  total: {
    flex: 1,
    gap: theme.space(1),
    padding: theme.space(4),
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.surface,
  },
  totalLabel: {
    fontSize: theme.font.sizeSm,
    color: theme.colors.textMuted,
  },
  totalAmount: {
    fontSize: theme.font.sizeLg,
    fontWeight: theme.font.weightBold,
  },
  positive: {
    color: theme.colors.positive,
  },
  negative: {
    color: theme.colors.negative,
  },
  nothing: {
    fontSize: theme.font.sizeMd,
    color: theme.colors.textMuted,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space(3),
    minHeight: 64,
    paddingHorizontal: theme.space(4),
    paddingVertical: theme.space(2),
  },
  rowText: {
    flex: 1,
    gap: theme.space(0.5),
  },
  name: {
    fontSize: theme.font.sizeMd,
    fontWeight: theme.font.weightBold,
    color: theme.colors.text,
  },
  hint: {
    fontSize: theme.font.sizeSm,
    color: theme.colors.textMuted,
  },
  muted: {
    fontSize: theme.font.sizeSm,
    color: theme.colors.textMuted,
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.6,
  },
}));
