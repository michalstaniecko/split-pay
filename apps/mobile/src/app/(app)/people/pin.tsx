import { useLingui } from '@lingui/react/macro';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { Button } from '@/components/button';
import { ListGroup } from '@/components/list-group';
import type { PeopleView, PersonView } from '@/features/people/people';
import { PeopleGate } from '@/features/people/people-gate';
import { useSetPinned } from '@/features/people/people-query';
import { MemberAvatar } from '@/features/photos/member-avatar';
import { closeSheet } from '@/lib/close-sheet';

/** "Przypnij osobę": everyone with an account I share an active group with, and why the others can't be pinned. */
export default function PinPersonSheet() {
  return <PeopleGate>{(people) => <PinPerson people={people} />}</PeopleGate>;
}

function PinPerson({ people: { everyone, withoutAccount } }: { people: PeopleView }) {
  const { t } = useLingui();
  const setPinned = useSetPinned();
  const names = withoutAccount.join(', ');
  return (
    <ScrollView nestedScrollEnabled style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.title} accessibilityRole="header">{t`Przypnij osobę`}</Text>
        <Text style={styles.muted}>{t`Osoby z kontem, z którymi masz wspólne aktywne grupy.`}</Text>
      </View>
      {everyone.length > 0 ? (
        <ListGroup>
          {everyone.map((person) => (
            <CandidateRow
              key={person.userId}
              person={person}
              onToggle={() => setPinned.mutate({ userId: person.userId, pinned: !person.pinned })}
            />
          ))}
        </ListGroup>
      ) : (
        <Text style={styles.muted}>{t`Na razie nie ma takich osób. Zaproś znajomych linkiem grupy.`}</Text>
      )}
      {setPinned.isError ? (
        <Text style={styles.error}>{t`Nie udało się zapisać. Spróbuj ponownie.`}</Text>
      ) : null}
      {withoutAccount.length > 0 ? (
        <View style={styles.header}>
          <Text style={styles.subtitle}>{t`Bez konta: ${names}`}</Text>
          <Text style={styles.muted}>
            {t`Te osoby są wpisane tylko z imienia, więc nie wiadomo, czy to ta sama osoba w różnych grupach. Przypniesz je, gdy dołączą przez link grupy.`}
          </Text>
        </View>
      ) : null}
      <Button label={t`Gotowe`} onPress={closeSheet} />
    </ScrollView>
  );
}

function CandidateRow({ person, onToggle }: { person: PersonView; onToggle: () => void }) {
  const { t } = useLingui();
  const { name, pinned } = person;
  return (
    <View style={styles.row}>
      <MemberAvatar name={name} url={person.avatarUrl} size={40} />
      <View style={styles.rowText}>
        <Text style={styles.name} numberOfLines={1}>
          {name}
        </Text>
        <Text style={styles.muted} numberOfLines={1}>
          {person.groups.map((g) => g.name).join(', ')}
        </Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={pinned ? t`Odepnij: ${name}` : t`Przypnij: ${name}`}
        accessibilityState={{ selected: pinned }}
        onPress={onToggle}
        hitSlop={4}
        style={({ pressed }) => [styles.toggle, pinned && styles.togglePinned, pressed && styles.pressed]}>
        <Text style={[styles.toggleLabel, pinned && styles.togglePinnedLabel]}>{pinned ? t`Przypięta` : t`Przypnij`}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  content: {
    gap: theme.space(4),
    paddingHorizontal: theme.space(4),
    paddingTop: theme.space(6),
    paddingBottom: theme.space(10),
  },
  header: {
    gap: theme.space(1),
  },
  title: {
    fontSize: theme.font.sizeLg,
    fontWeight: theme.font.weightBold,
    color: theme.colors.text,
  },
  subtitle: {
    fontSize: theme.font.sizeSm,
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
  toggle: {
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: theme.space(3),
    borderRadius: theme.radius.pill,
    borderWidth: 1,
    borderColor: theme.colors.primary,
  },
  togglePinned: {
    backgroundColor: theme.colors.primary,
  },
  toggleLabel: {
    fontSize: theme.font.sizeSm,
    fontWeight: theme.font.weightBold,
    color: theme.colors.primary,
  },
  togglePinnedLabel: {
    color: theme.colors.onPrimary,
  },
  pressed: {
    opacity: 0.6,
  },
}));
