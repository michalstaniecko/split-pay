import { plural } from '@lingui/core/macro';
import { useLingui } from '@lingui/react/macro';
import type { PersonBalance } from '@split-pay/shared';
import { randomUUID } from 'expo-crypto';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { Button } from '@/components/button';
import { GroupAvatar } from '@/components/group-avatar';
import { ListGroup } from '@/components/list-group';
import { PayoutDetailsBox } from '@/features/balances/payout-details-box';
import { todayLocalDate } from '@/features/entries/expense-draft';
import type { PersonView } from '@/features/people/people';
import { PersonGate } from '@/features/people/people-gate';
import { isBalanceChanged, type CountedGroup, useSettleWithPerson } from '@/features/people/people-query';
import { recordedSettlements } from '@/features/people/recorded-settlements';
import { useFormatters } from '@/i18n/use-formatters';
import { closeSheet } from '@/lib/close-sheet';

/**
 * Settling the whole balance with a person in one currency (ADR-0035): one
 * transfer of the net amount outside the app, recorded as an ordinary
 * settlement in each group.
 */
export default function SettleWithPersonSheet() {
  const { userId, currency } = useLocalSearchParams<{ userId: string; currency: string }>();
  return (
    <PersonGate userId={userId}>
      {(person) => {
        const balance = person.balances.find((b) => b.currency === currency);
        return balance ? <SettleForm person={person} balance={balance} /> : <NothingToSettle />;
      }}
    </PersonGate>
  );
}

function NothingToSettle() {
  const { t } = useLingui();
  return (
    <View style={[styles.container, styles.content]}>
      <Text style={styles.title}>{t`Wszystko rozliczone`}</Text>
      <Button variant="tertiary" label={t`Zamknij`} onPress={closeSheet} />
    </View>
  );
}

function SettleForm({ person, balance }: { person: PersonView; balance: PersonBalance<CountedGroup> }) {
  const { t } = useLingui();
  const format = useFormatters();
  const settle = useSettleWithPerson(person.userId);
  // One id per group and sheet: a retry after a lost response can't record a settlement twice.
  const [entryIds] = useState(() => new Map(person.groups.map((g) => [g.groupId, randomUUID()])));
  const { net, currency, groups } = balance;
  const { name } = person;
  const count = groups.length;

  const save = () =>
    settle.mutate(
      {
        currency,
        today: todayLocalDate(),
        settlements: groups.map((g) => ({
          id: entryIds.get(g.groupId) ?? randomUUID(),
          groupId: g.groupId,
          amount: g.amount,
        })),
      },
      {
        onSuccess: (settlements) => {
          recordedSettlements.set({ userId: person.userId, settlements });
          closeSheet();
        },
      },
    );

  return (
    <ScrollView nestedScrollEnabled style={styles.container} contentContainerStyle={styles.content}>
      <View>
        <Text style={styles.title} accessibilityRole="header">
          {net > 0 ? t`${name} → Tobie` : net < 0 ? t`Ty → ${name}` : t`Wychodzicie na zero`}
        </Text>
        <Text style={styles.net}>{format.amount(Math.abs(net), currency)}</Text>
        <Text style={styles.muted}>
          {net === 0
            ? t`Nikt nic nie przelewa. Zapisane spłaty wyrównają grupy.`
            : count > 1
              ? t`Jeden przelew za wszystkie grupy.`
              : t`Spłata w jednej grupie.`}
        </Text>
      </View>
      {net < 0 && groups[0] ? <PayoutDetailsBox groupId={groups[0].groupId} memberId={groups[0].memberId} /> : null}
      <View style={styles.heading}>
        <Text style={styles.subtitle} accessibilityRole="header">{t`Co zapiszemy w grupach`}</Text>
        <Text style={styles.muted}>{t`Inne osoby w grupach zobaczą zwykłe spłaty.`}</Text>
      </View>
      <ListGroup>
        {groups.map((group) => (
          <View key={group.groupId} style={styles.row}>
            <GroupAvatar emoji={group.emoji} color={group.color} size={36} />
            <View style={styles.rowText}>
              <Text style={styles.groupName} numberOfLines={2}>
                {group.name}
              </Text>
              <Text style={styles.muted}>{group.amount > 0 ? t`${name} → Tobie` : t`Ty → ${name}`}</Text>
            </View>
            <Text style={styles.amount}>{format.amount(Math.abs(group.amount), currency)}</Text>
          </View>
        ))}
      </ListGroup>
      {settle.isError ? (
        <Text style={styles.error}>
          {isBalanceChanged(settle.error)
            ? t`Saldo zmieniło się w międzyczasie. Sprawdź nowe kwoty i zapisz jeszcze raz.`
            : t`Nie udało się zapisać spłaty. Spróbuj ponownie.`}
        </Text>
      ) : null}
      <Button
        label={plural(count, { one: 'Zapisz spłatę', few: 'Zapisz # spłaty', many: 'Zapisz # spłat', other: 'Zapisz # spłaty' })}
        loading={settle.isPending}
        onPress={save}
      />
      <Button variant="tertiary" label={t`Zamknij`} onPress={closeSheet} />
    </ScrollView>
  );
}

const styles = StyleSheet.create((theme) => ({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  content: {
    gap: theme.space(3),
    paddingHorizontal: theme.space(4),
    paddingTop: theme.space(6),
    paddingBottom: theme.space(10),
  },
  title: {
    fontSize: theme.font.sizeLg,
    fontWeight: theme.font.weightBold,
    color: theme.colors.text,
  },
  net: {
    fontSize: theme.font.sizeXl,
    fontWeight: theme.font.weightBold,
    color: theme.colors.text,
  },
  heading: {
    gap: theme.space(0.5),
    marginTop: theme.space(2),
  },
  subtitle: {
    fontSize: theme.font.sizeMd,
    fontWeight: theme.font.weightBold,
    color: theme.colors.text,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space(3),
    minHeight: 60,
    paddingHorizontal: theme.space(4),
    paddingVertical: theme.space(2),
  },
  rowText: {
    flex: 1,
    gap: theme.space(0.5),
  },
  groupName: {
    fontSize: theme.font.sizeMd,
    color: theme.colors.text,
  },
  amount: {
    fontSize: theme.font.sizeMd,
    fontWeight: theme.font.weightBold,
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
