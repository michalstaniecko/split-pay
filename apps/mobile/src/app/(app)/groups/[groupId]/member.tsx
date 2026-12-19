import { useLingui } from '@lingui/react/macro';
import { availableGroupActions } from '@split-pay/shared';
import { useQuery } from '@tanstack/react-query';
import { randomUUID } from 'expo-crypto';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, Text, View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { TextInput } from '@/components/text-input';
import { Button } from '@/components/button';
import { GroupNotFound } from '@/components/group-not-found';
import { useRemoveMemberAccount } from '@/features/groups/group-lifecycle-query';
import { type MemberActions, memberActions, memberRows, parseMemberName } from '@/features/groups/member-form';
import { type GroupDetailData, groupQuery, useAddMember, useRenameMember } from '@/features/groups/groups-query';
import { nameMembers } from '@/features/groups/member-name';
import { reportRoute } from '@/features/moderation/report-target';
import { useLocale } from '@/i18n/locale-provider';
import { authClient } from '@/lib/auth-client';
import { closeSheet } from '@/lib/close-sheet';

/**
 * Sheet from Group info: adds a member without an account (no `memberId`), or
 * for a member (`memberId`) offers what `memberActions` allows: renaming
 * (ADR-0007, ADR-0008), reporting the name and removing their account from the
 * group (#220, ADR-0032).
 */
export default function MemberSheet() {
  const { theme } = useUnistyles();
  const { groupId, memberId } = useLocalSearchParams<{ groupId: string; memberId?: string }>();
  const group = useQuery(groupQuery(groupId));

  if (group.isPending) return <ActivityIndicator style={styles.loading} color={theme.colors.primary} />;
  if (group.isError) return <GroupNotFound error={group.error} onRetry={() => void group.refetch()} />;
  return <MemberForm key={memberId ?? 'new'} group={group.data} memberId={memberId} />;
}

function MemberForm({ group, memberId }: { group: GroupDetailData; memberId: string | undefined }) {
  const { t } = useLingui();
  const { theme } = useUnistyles();
  const userId = authClient.useSession().data?.user.id;
  const { locale } = useLocale();
  const row = memberId ? memberRows(nameMembers(group, locale), userId).find((m) => m.id === memberId) : undefined;
  const actions = row ? memberActions(row, group) : undefined;
  const existing = memberId ? group.members.find((m) => m.id === memberId) : undefined;
  // One id per form: a retry after a lost response cannot add the member twice.
  const [id] = useState(() => randomUUID());
  // A removed name (ADR-0019) starts empty: renaming replaces the marker with a name.
  const [name, setName] = useState(existing?.displayName ?? '');
  const [invalid, setInvalid] = useState(false);
  const addMember = useAddMember(group.id);
  const renameMember = useRenameMember(group.id);
  const mutation = existing ? renameMember : addMember;

  if (memberId && !existing) {
    return (
      <View style={styles.container}>
        <Text style={styles.text}>{t`Tej osoby nie ma już w grupie.`}</Text>
        <Button variant="secondary" label={t`Zamknij`} onPress={closeSheet} />
      </View>
    );
  }

  const submit = () => {
    const parsed = parseMemberName(name);
    if (!parsed.ok) {
      setInvalid(true);
      return;
    }
    const onSuccess = () => closeSheet();
    if (existing) renameMember.mutate({ memberId: existing.id, displayName: parsed.displayName }, { onSuccess });
    else addMember.mutate({ id, displayName: parsed.displayName }, { onSuccess });
  };

  const { claiming } = availableGroupActions(group);

  if (row && actions && !actions.rename) {
    return <MemberOptions group={group} member={row} actions={actions} />;
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>
        {existing ? t`Zmień imię` : claiming ? t`Dodaj osobę bez konta` : t`Dodaj osobę`}
      </Text>
      {/* Nobody can claim a member of a local group (ADR-0021). */}
      {existing || !claiming ? null : (
        <Text style={styles.hint}>{t`Wpisujesz za nią wydatki. Później może przejąć swój profil.`}</Text>
      )}
      <TextInput
        value={name}
        onChangeText={(value) => {
          setName(value);
          setInvalid(false);
        }}
        onSubmitEditing={submit}
        placeholder={t`Imię`}
        accessibilityLabel={t`Imię`}
        placeholderTextColor={theme.colors.textMuted}
        maxLength={60}
        autoFocus
        returnKeyType="done"
        style={[styles.input, invalid && styles.inputInvalid]}
      />
      {invalid ? <Text style={styles.error}>{t`Podaj imię.`}</Text> : null}
      {mutation.isError ? <Text style={styles.error}>{t`Nie udało się zapisać. Spróbuj ponownie.`}</Text> : null}
      <Button label={existing ? t`Zapisz` : t`Dodaj`} onPress={submit} loading={mutation.isPending} />
      {row && actions ? <MemberReportAndRemove group={group} member={row} actions={actions} /> : null}
      <Button variant="secondary" label={t`Anuluj`} onPress={closeSheet} />
    </View>
  );
}

/** A member I can't rename (someone else with an account, or anyone in an archived group). */
function MemberOptions({
  group,
  member,
  actions,
}: {
  group: GroupDetailData;
  member: { id: string; displayName: string };
  actions: MemberActions;
}) {
  const { t } = useLingui();
  return (
    <View style={styles.container}>
      <Text style={styles.title}>{member.displayName}</Text>
      <MemberReportAndRemove group={group} member={member} actions={actions} />
      <Button variant="secondary" label={t`Zamknij`} onPress={closeSheet} />
    </View>
  );
}

/** "Zgłoś członka" and "Usuń z grupy", as far as `actions` allow. */
function MemberReportAndRemove({
  group,
  member,
  actions,
}: {
  group: GroupDetailData;
  member: { id: string; displayName: string };
  actions: MemberActions;
}) {
  const { t } = useLingui();
  const removeAccount = useRemoveMemberAccount(group.id);
  const name = member.displayName;
  const confirmRemove = () =>
    Alert.alert(
      t`Usunąć ${name} z grupy?`,
      t`${name} straci dostęp do grupy i zostanie w niej jako członek bez konta. Wpisy i salda się nie zmienią. Tego nie można cofnąć, ale ${name} może wrócić przez link grupy, dopóki go nie unieważnisz.`,
      [
        { text: t`Anuluj`, style: 'cancel' },
        {
          text: t`Usuń z grupy`,
          style: 'destructive',
          onPress: () =>
            removeAccount.mutate(member.id, {
              onSuccess: closeSheet,
              onError: () => Alert.alert(t`Nie udało się usunąć z grupy. Spróbuj ponownie.`),
            }),
        },
      ],
    );

  return (
    <>
      {actions.report ? (
        <Button
          variant="secondary"
          label={t`Zgłoś członka`}
          onPress={() => router.replace(reportRoute({ kind: 'member', groupId: group.id, memberId: member.id }))}
        />
      ) : null}
      {actions.removeFromGroup ? (
        <Button variant="secondary" label={t`Usuń z grupy`} loading={removeAccount.isPending} onPress={confirmRemove} />
      ) : null}
    </>
  );
}

const styles = StyleSheet.create((theme) => ({
  loading: {
    flex: 1,
    padding: theme.space(6),
    backgroundColor: theme.colors.background,
  },
  container: {
    gap: theme.space(3),
    padding: theme.space(4),
    paddingBottom: theme.space(8),
    backgroundColor: theme.colors.background,
  },
  title: {
    fontSize: theme.font.sizeLg,
    fontWeight: theme.font.weightBold,
    color: theme.colors.text,
  },
  text: {
    fontSize: theme.font.sizeMd,
    color: theme.colors.text,
  },
  hint: {
    fontSize: theme.font.sizeSm,
    color: theme.colors.textMuted,
  },
  input: {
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
  error: {
    fontSize: theme.font.sizeSm,
    color: theme.colors.negative,
  },
}));
