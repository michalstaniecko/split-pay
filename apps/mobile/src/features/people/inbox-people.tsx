import { useLingui } from '@lingui/react/macro';
import { router } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { Icon } from '@/components/icon';
import { MemberAvatar } from '@/features/photos/member-avatar';
import { useFormatters } from '@/i18n/use-formatters';
import { useRefreshOnFocus } from '@/lib/use-refresh-on-focus';
import { NetAmounts } from './net-amounts';
import { balanceDirection, type PeopleView, type PersonView } from './people';
import { usePeople } from './people-query';
import { personLabel } from './person-label';

/**
 * "Osoby" above the group list (ADR-0035): pinned people with the balance
 * across our groups. Absent until there is someone to pin, and while people
 * can't be loaded (offline, an older API), so the inbox never waits for it.
 */
export function InboxPeople() {
  const people = usePeople();
  useRefreshOnFocus(people.refetch);
  if (!people.data || people.data.everyone.length === 0) return null;
  return <InboxPeopleView people={people.data} />;
}

export function InboxPeopleView({ people: { pinned } }: { people: PeopleView }) {
  const { t } = useLingui();
  const { theme } = useUnistyles();
  const openPin = () => router.push('/people/pin');
  return (
    <View style={styles.section}>
      <View style={styles.header}>
        <Text style={styles.heading} accessibilityRole="header">{t`Osoby`}</Text>
        {pinned.length > 0 ? (
          <Pressable accessibilityRole="button" onPress={() => router.push('/people')} style={styles.all}>
            <Text style={styles.allLabel}>{t`Wszystkie`}</Text>
            <Icon name="ChevronRight" size={theme.font.sizeSm} color={theme.colors.primary} />
          </Pressable>
        ) : null}
      </View>
      {pinned.length > 0 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.strip}>
          {pinned.map((person) => (
            <PersonCard key={person.userId} person={person} />
          ))}
          <Pressable
            accessibilityRole="button"
            onPress={openPin}
            style={({ pressed }) => [styles.pinCard, pressed && styles.pressed]}>
            <Icon name="Pin" size={theme.font.sizeLg} color={theme.colors.primary} />
            <Text style={styles.pinLabel}>{t`Przypnij osobę`}</Text>
          </Pressable>
        </ScrollView>
      ) : (
        <Pressable
          accessibilityRole="button"
          onPress={openPin}
          style={({ pressed }) => [styles.invitation, pressed && styles.pressed]}>
          <Icon name="Pin" size={theme.font.sizeLg} color={theme.colors.primary} />
          <View style={styles.invitationText}>
            <Text style={styles.invitationTitle}>{t`Przypnij osobę`}</Text>
            <Text style={styles.muted}>{t`Zobacz jedno saldo z kimś, z kim dzielisz kilka grup.`}</Text>
          </View>
        </Pressable>
      )}
      <Text style={[styles.heading, styles.groupsHeading]} accessibilityRole="header">{t`Grupy`}</Text>
    </View>
  );
}

function PersonCard({ person }: { person: PersonView }) {
  const { t } = useLingui();
  const format = useFormatters();
  const caption = {
    theyPay: t`Oddaje ci`,
    iPay: t`Oddajesz`,
    mixed: t`Saldo`,
    even: t`Saldo`,
    settled: t`Saldo`,
  }[balanceDirection(person.balances)];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={personLabel(person, format.spokenAmount)}
      onPress={() => router.push({ pathname: '/people/[userId]', params: { userId: person.userId } })}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <View style={styles.person}>
        <MemberAvatar name={person.name} url={person.avatarUrl} size={32} />
        <Text style={styles.name} numberOfLines={1}>
          {person.name}
        </Text>
      </View>
      <View>
        <Text style={styles.muted}>{caption}</Text>
        <NetAmounts balances={person.balances} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create((theme) => ({
  section: {
    paddingBottom: theme.space(1),
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 44,
    paddingHorizontal: theme.space(4),
  },
  heading: {
    fontSize: theme.font.sizeSm,
    fontWeight: theme.font.weightBold,
    color: theme.colors.textMuted,
  },
  groupsHeading: {
    paddingTop: theme.space(4),
    paddingHorizontal: theme.space(4),
  },
  all: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 44,
  },
  allLabel: {
    fontSize: theme.font.sizeSm,
    fontWeight: theme.font.weightBold,
    color: theme.colors.primary,
  },
  strip: {
    gap: theme.space(2.5),
    paddingHorizontal: theme.space(4),
  },
  card: {
    minWidth: 124,
    maxWidth: 200,
    gap: theme.space(2),
    padding: theme.space(3),
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.surface,
  },
  person: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space(2),
  },
  name: {
    flexShrink: 1,
    fontSize: theme.font.sizeMd,
    fontWeight: theme.font.weightBold,
    color: theme.colors.text,
  },
  pinCard: {
    width: 96,
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.space(2),
    padding: theme.space(2),
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: theme.colors.primary,
    borderRadius: theme.radius.lg,
  },
  pinLabel: {
    fontSize: theme.font.sizeSm,
    fontWeight: theme.font.weightBold,
    color: theme.colors.primary,
    textAlign: 'center',
  },
  invitation: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space(3),
    marginHorizontal: theme.space(4),
    padding: theme.space(4),
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: theme.colors.primary,
    borderRadius: theme.radius.lg,
  },
  invitationText: {
    flex: 1,
    gap: theme.space(0.5),
  },
  invitationTitle: {
    fontSize: theme.font.sizeMd,
    fontWeight: theme.font.weightBold,
    color: theme.colors.primary,
  },
  muted: {
    fontSize: theme.font.sizeSm,
    color: theme.colors.textMuted,
  },
  pressed: {
    opacity: 0.6,
  },
}));
