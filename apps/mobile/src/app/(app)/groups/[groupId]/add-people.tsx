import { useLingui } from '@lingui/react/macro';
import { availableGroupActions } from '@split-pay/shared';
import { randomUUID } from 'expo-crypto';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { Button } from '@/components/button';
import { GroupNotFound } from '@/components/group-not-found';
import { Icon } from '@/components/icon';
import { TextInput } from '@/components/text-input';
import { canShareLinks } from '@/features/group-link/group-link';
import { GroupSharePanel } from '@/features/group-link/group-share-panel';
import { type GroupDetail, useAddMember, useGroup } from '@/features/groups/groups-query';
import { parseMemberName } from '@/features/groups/member-form';

/**
 * The "Dodaj osoby" step (#150): shown on top of the Conversation right after
 * creating a synced group, and from the Conversation's "only you" banner. It
 * offers the group link (#148) and adds members without an account by name.
 * "Gotowe" and "Zrobię to później" both land on the Conversation, which is
 * underneath; opened directly (web) it replaces this step.
 */
export default function AddPeopleSheet() {
  const { theme } = useUnistyles();
  const { groupId } = useLocalSearchParams<{ groupId: string }>();
  const group = useGroup(groupId);

  if (group.isPending) return <ActivityIndicator style={styles.loading} color={theme.colors.primary} />;
  if (group.isError) return <GroupNotFound error={group.error} onRetry={() => void group.refetch()} />;
  return <AddPeople group={group.data} />;
}

const toConversation = (groupId: string) => router.dismissTo({ pathname: '/groups/[groupId]', params: { groupId } });

function AddPeople({ group }: { group: GroupDetail }) {
  const { t } = useLingui();
  const { theme } = useUnistyles();
  // One id per person being typed: a retry after a lost response cannot add them twice.
  const [id, setId] = useState(() => randomUUID());
  const [name, setName] = useState('');
  const [invalid, setInvalid] = useState(false);
  const [added, setAdded] = useState<{ id: string; displayName: string }[]>([]);
  const addMember = useAddMember(group.id);
  const actions = availableGroupActions(group);
  const open = group.archivedAt === null;
  const shareable = actions.groupLink && canShareLinks(group);

  /** Adds the typed name; `then` runs once it is saved. A blank field with `then` just runs it. */
  const add = (then?: () => void) => {
    if (then && name.trim() === '') {
      then();
      return;
    }
    const parsed = parseMemberName(name);
    if (!parsed.ok) {
      setInvalid(true);
      return;
    }
    addMember.mutate(
      { id, displayName: parsed.displayName },
      {
        onSuccess: () => {
          setAdded((current) => [...current, { id, displayName: parsed.displayName }]);
          setId(randomUUID());
          setName('');
          then?.();
        },
      },
    );
  };
  const finish = () => toConversation(group.id);

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        nestedScrollEnabled
        style={styles.flex}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <Text style={styles.heading} accessibilityRole="header">
            {t`Dodaj osoby do „${group.name}”`}
          </Text>
          <Text style={styles.muted}>{t`Wydatki podzielisz z osobami, które są w grupie.`}</Text>
        </View>

        {shareable ? (
          <View style={styles.section}>
            <Text style={styles.label}>{t`Zaproś przez link`}</Text>
            <GroupSharePanel groupId={group.id} groupName={group.name} />
          </View>
        ) : null}

        {open ? (
          <View style={styles.section}>
            <Text style={styles.label}>{actions.claiming ? t`Dodaj osobę bez konta` : t`Dodaj osobę`}</Text>
            {/* Nobody can claim a member of a local group (ADR-0021). */}
            {actions.claiming ? (
              <Text style={styles.muted}>{t`Wpisujesz za nią wydatki. Później może przejąć swój profil.`}</Text>
            ) : null}
            {added.length > 0 ? (
              <View style={styles.added} accessibilityLabel={t`Dodane osoby`}>
                {added.map((person) => (
                  <View key={person.id} style={styles.addedRow}>
                    <Icon name="Check" size={theme.font.sizeMd} color={theme.colors.positive} />
                    <Text style={styles.addedName} numberOfLines={1}>
                      {person.displayName}
                    </Text>
                  </View>
                ))}
              </View>
            ) : null}
            <View style={styles.addRow}>
              <TextInput
                value={name}
                onChangeText={(value) => {
                  setName(value);
                  setInvalid(false);
                }}
                onSubmitEditing={() => add()}
                submitBehavior="submit"
                placeholder={t`Imię`}
                accessibilityLabel={t`Imię`}
                placeholderTextColor={theme.colors.textMuted}
                maxLength={60}
                returnKeyType="done"
                style={[styles.input, invalid && styles.inputInvalid]}
              />
              <View style={styles.addButton}>
                <Button variant="secondary" label={t`Dodaj`} onPress={() => add()} loading={addMember.isPending} />
              </View>
            </View>
            {invalid ? <Text style={styles.error}>{t`Podaj imię.`}</Text> : null}
            {addMember.isError ? <Text style={styles.error}>{t`Nie udało się zapisać. Spróbuj ponownie.`}</Text> : null}
          </View>
        ) : (
          <Text style={styles.muted}>{t`Do zarchiwizowanej grupy nie można dodawać osób.`}</Text>
        )}

        <View style={styles.actions}>
          <Button label={t`Gotowe`} onPress={() => (open ? add(finish) : finish())} disabled={addMember.isPending} />
          <Button variant="secondary" label={t`Zrobię to później`} onPress={finish} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create((theme) => ({
  flex: {
    flex: 1,
  },
  loading: {
    flex: 1,
    padding: theme.space(6),
    backgroundColor: theme.colors.background,
  },
  content: {
    gap: theme.space(6),
    padding: theme.space(4),
    paddingTop: theme.space(6),
    paddingBottom: theme.space(10),
    backgroundColor: theme.colors.background,
  },
  header: {
    gap: theme.space(1),
  },
  heading: {
    fontSize: theme.font.sizeLg,
    fontWeight: theme.font.weightBold,
    color: theme.colors.text,
  },
  section: {
    gap: theme.space(2),
  },
  label: {
    fontSize: theme.font.sizeMd,
    fontWeight: theme.font.weightBold,
    color: theme.colors.text,
  },
  muted: {
    fontSize: theme.font.sizeSm,
    color: theme.colors.textMuted,
  },
  added: {
    gap: theme.space(1),
  },
  addedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space(2),
    minHeight: 32,
  },
  addedName: {
    flexShrink: 1,
    fontSize: theme.font.sizeMd,
    color: theme.colors.text,
  },
  addRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space(2),
  },
  input: {
    flex: 1,
    minHeight: 48,
    paddingHorizontal: theme.space(3),
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
    color: theme.colors.text,
    fontSize: theme.font.sizeMd,
    textAlign: 'auto',
  },
  inputInvalid: {
    borderColor: theme.colors.negative,
  },
  addButton: {
    minWidth: 88,
  },
  error: {
    fontSize: theme.font.sizeSm,
    color: theme.colors.negative,
  },
  actions: {
    gap: theme.space(2),
  },
}));
