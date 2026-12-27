import { plural } from '@lingui/core/macro';
import { useLingui } from '@lingui/react/macro';
import type { PersonBalance } from '@split-pay/shared';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { Button } from '@/components/button';
import { GroupAvatar } from '@/components/group-avatar';
import { Icon } from '@/components/icon';
import { Section } from '@/components/section';
import { UndoSnackbar } from '@/features/entries/undo-snackbar';
import { groupsWithoutPayments, type PersonView, remindedToday } from '@/features/people/people';
import { PersonGate } from '@/features/people/people-gate';
import {
  type CountedGroup,
  type PersonGroup,
  type RecordedSettlement,
  useNudgePerson,
  useRefreshPeople,
  useSetPinned,
  useUndoSettlements,
} from '@/features/people/people-query';
import { recordedSettlements, useRecordedSettlements } from '@/features/people/recorded-settlements';
import { signedAmount } from '@/features/people/signed-amount';
import { MemberAvatar } from '@/features/photos/member-avatar';
import { useFormatters } from '@/i18n/use-formatters';
import { useRefreshOnFocus } from '@/lib/use-refresh-on-focus';

/** Balance with a person (ADR-0035): one card per currency with the groups it adds up from. */
export default function PersonScreen() {
  const { userId } = useLocalSearchParams<{ userId: string }>();
  useRefreshOnFocus(useRefreshPeople());
  return <PersonGate userId={userId}>{(person) => <Person person={person} />}</PersonGate>;
}

function Person({ person }: { person: PersonView }) {
  const { t } = useLingui();
  const insets = useSafeAreaInsets();
  const recorded = useRecordedSettlements(person.userId);
  const quietGroups = groupsWithoutPayments(person);
  return (
    <View style={styles.container}>
      <Stack.Screen options={{ headerRight: () => <PinButton person={person} /> }} />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.person}>
          <MemberAvatar name={person.name} url={person.avatarUrl} size={56} />
          <View style={styles.personText}>
            <Text style={styles.personName} accessibilityRole="header">
              {person.name}
            </Text>
            <Text style={styles.muted}>
              {plural(person.groups.length, {
                one: '# wspólna grupa',
                few: '# wspólne grupy',
                many: '# wspólnych grup',
                other: '# wspólnej grupy',
              })}
            </Text>
          </View>
        </View>
        {person.balances.length === 0 && person.uncounted.length === 0 ? (
          <Section title={t`Wszystko rozliczone`}>
            <Text style={styles.muted}>{t`W żadnej aktywnej grupie nic między wami nie zostało.`}</Text>
          </Section>
        ) : (
          person.balances.map((balance) => <BalanceCard key={balance.currency} person={person} balance={balance} />)
        )}
        {person.uncounted.length > 0 ? (
          <Section title={t`Nie udało się policzyć`}>
            <Text style={styles.muted}>{t`Te grupy nie są wliczone w saldo. Sprawdź je osobno.`}</Text>
            <View>
              {person.uncounted.map((group) => (
                <GroupRow key={group.groupId} group={group} />
              ))}
            </View>
          </Section>
        ) : null}
        {quietGroups.length > 0 ? (
          <Section title={t`Bez spłat między wami`}>
            <Text style={styles.muted}>
              {t`Tu nic sobie nie oddajecie. Każde z was może mieć spłaty z innymi osobami.`}
            </Text>
            <View>
              {quietGroups.map((group) => (
                <GroupRow key={group.groupId} group={group} />
              ))}
            </View>
          </Section>
        ) : null}
        <Text style={[styles.muted, styles.footnote]}>{t`Liczymy tylko aktywne grupy, bez zarchiwizowanych.`}</Text>
      </ScrollView>
      {recorded ? (
        <View style={{ paddingBottom: insets.bottom }}>
          <UndoSettlements settlements={recorded} />
        </View>
      ) : null}
    </View>
  );
}

function PinButton({ person }: { person: PersonView }) {
  const { t } = useLingui();
  const { theme } = useUnistyles();
  const setPinned = useSetPinned();
  return (
    <Pressable
      accessibilityRole="button"
      hitSlop={8}
      onPress={() => setPinned.mutate({ userId: person.userId, pinned: !person.pinned })}
      style={styles.pin}>
      <Icon name="Pin" color={theme.colors.primary} />
      <Text style={styles.pinLabel}>{person.pinned ? t`Odepnij` : t`Przypnij`}</Text>
    </Pressable>
  );
}

function BalanceCard({ person, balance }: { person: PersonView; balance: PersonBalance<CountedGroup> }) {
  const { t } = useLingui();
  const format = useFormatters();
  const { net, currency } = balance;
  const { name } = person;
  const amount = format.amount(Math.abs(net), currency);
  const settle = () =>
    router.push({ pathname: '/people/[userId]/settle', params: { userId: person.userId, currency } });
  return (
    <Section>
      <View>
        <Text style={styles.caption}>
          {net > 0 ? t`${name} oddaje ci` : net < 0 ? t`Oddajesz: ${name}` : t`Wychodzicie na zero`}
        </Text>
        <Text style={[styles.net, net > 0 && styles.positive, net < 0 && styles.negative]}>{amount}</Text>
      </View>
      <View>
        {balance.groups.map((group) => (
          <GroupRow key={group.groupId} group={group} payment={{ amount: group.amount, personName: name }} />
        ))}
      </View>
      <View style={styles.actions}>
        <View style={styles.action}>
          <Button label={net < 0 ? t`Oddaj` : net > 0 ? t`Zapisz spłatę` : t`Wyrównaj`} onPress={settle} />
        </View>
        {net > 0 ? (
          <View style={styles.action}>
            <NudgePerson userId={person.userId} balance={balance} />
          </View>
        ) : null}
      </View>
    </Section>
  );
}

function NudgePerson({ userId, balance }: { userId: string; balance: PersonBalance<CountedGroup> }) {
  const { t } = useLingui();
  const nudge = useNudgePerson(userId);
  const reminded = nudge.isSuccess || remindedToday(balance, new Date().toISOString());
  return (
    <Button
      variant="secondary"
      label={reminded ? t`przypomniano dziś` : nudge.isError ? t`Spróbuj ponownie` : t`Przypomnij`}
      disabled={reminded}
      loading={nudge.isPending}
      onPress={() => nudge.mutate(balance.currency)}
    />
  );
}

/** A shared group; opens its balance drawer, where the same amount is among "Kto komu oddaje". */
function GroupRow({ group, payment }: { group: PersonGroup; payment?: { amount: number; personName: string } }) {
  const { theme } = useUnistyles();
  const format = useFormatters();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push({ pathname: '/groups/[groupId]/balances', params: { groupId: group.groupId } })}
      style={({ pressed }) => [styles.group, pressed && styles.pressed]}>
      <GroupAvatar emoji={group.emoji} color={group.color} size={36} />
      <View style={styles.groupText}>
        <Text style={styles.groupName} numberOfLines={2}>
          {group.name}
        </Text>
        {payment ? <PaymentDirection {...payment} /> : null}
      </View>
      {payment ? (
        <Text style={[styles.groupAmount, payment.amount > 0 ? styles.positive : styles.negative]}>
          {signedAmount(payment.amount, format.amount(Math.abs(payment.amount), group.currency))}
        </Text>
      ) : null}
      <Icon name="ChevronRight" color={theme.colors.textMuted} />
    </Pressable>
  );
}

function PaymentDirection({ amount, personName }: { amount: number; personName: string }) {
  const { t } = useLingui();
  return <Text style={styles.muted}>{amount > 0 ? t`${personName} → Tobie` : t`Ty → ${personName}`}</Text>;
}

function UndoSettlements({ settlements }: { settlements: RecordedSettlement[] }) {
  const { t } = useLingui();
  const undo = useUndoSettlements();
  const hide = useCallback(() => recordedSettlements.set(null), []);
  return (
    <UndoSnackbar
      message={plural(settlements.length, {
        one: 'Zapisano # spłatę',
        few: 'Zapisano # spłaty',
        many: 'Zapisano # spłat',
        other: 'Zapisano # spłaty',
      })}
      busy={undo.isPending}
      onHide={hide}
      onUndo={() =>
        undo.mutate(settlements, {
          onSuccess: hide,
          onError: () => Alert.alert(t`Nie udało się cofnąć wszystkich spłat. Sprawdź je w grupach.`),
        })
      }
    />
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
  person: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space(3),
  },
  personText: {
    flex: 1,
    gap: theme.space(0.5),
  },
  personName: {
    fontSize: theme.font.sizeLg,
    fontWeight: theme.font.weightBold,
    color: theme.colors.text,
  },
  pin: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space(1.5),
    minHeight: 32,
  },
  pinLabel: {
    fontSize: theme.font.sizeSm,
    fontWeight: theme.font.weightBold,
    color: theme.colors.primary,
  },
  caption: {
    fontSize: theme.font.sizeMd,
    color: theme.colors.textMuted,
  },
  net: {
    fontSize: theme.font.sizeXl,
    fontWeight: theme.font.weightBold,
    color: theme.colors.text,
  },
  positive: {
    color: theme.colors.positive,
  },
  negative: {
    color: theme.colors.negative,
  },
  actions: {
    flexDirection: 'row',
    gap: theme.space(2),
  },
  action: {
    flex: 1,
  },
  group: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space(3),
    minHeight: 56,
    paddingVertical: theme.space(2),
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: theme.colors.border,
  },
  groupText: {
    flex: 1,
    gap: theme.space(0.5),
  },
  groupName: {
    fontSize: theme.font.sizeMd,
    color: theme.colors.text,
  },
  groupAmount: {
    fontSize: theme.font.sizeMd,
    fontWeight: theme.font.weightBold,
  },
  muted: {
    fontSize: theme.font.sizeSm,
    color: theme.colors.textMuted,
  },
  footnote: {
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.6,
  },
}));
