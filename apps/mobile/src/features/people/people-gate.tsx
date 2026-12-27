import { useLingui } from '@lingui/react/macro';
import type { ReactNode } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { Button } from '@/components/button';
import type { PeopleView, PersonView } from './people';
import { usePeople } from './people-query';

/** Loads people for a screen or sheet: a spinner first, and a retry when it fails (these amounts need a connection). */
export function PeopleGate({ children }: { children: (people: PeopleView) => ReactNode }) {
  const { t } = useLingui();
  const { theme } = useUnistyles();
  const people = usePeople();
  if (people.data) return children(people.data);
  if (people.isError || people.fetchStatus === 'paused') {
    return (
      <View style={styles.center}>
        <Text style={styles.muted}>{t`Nie udało się wczytać osób. Sprawdź połączenie z internetem.`}</Text>
        <Button variant="secondary" label={t`Spróbuj ponownie`} onPress={() => void people.refetch()} />
      </View>
    );
  }
  return <ActivityIndicator style={styles.center} color={theme.colors.primary} />;
}

/** `PeopleGate` for one person; they may be gone after leaving or archiving the last group we shared. */
export function PersonGate({ userId, children }: { userId: string; children: (person: PersonView) => ReactNode }) {
  const { t } = useLingui();
  return (
    <PeopleGate>
      {(people) => {
        const person = people.everyone.find((p) => p.userId === userId);
        if (person) return children(person);
        return (
          <View style={styles.center}>
            <Text style={styles.muted}>{t`Nie macie już wspólnych aktywnych grup.`}</Text>
          </View>
        );
      }}
    </PeopleGate>
  );
}

const styles = StyleSheet.create((theme) => ({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.space(3),
    padding: theme.space(6),
    backgroundColor: theme.colors.background,
  },
  muted: {
    fontSize: theme.font.sizeSm,
    color: theme.colors.textMuted,
    textAlign: 'center',
  },
}));
