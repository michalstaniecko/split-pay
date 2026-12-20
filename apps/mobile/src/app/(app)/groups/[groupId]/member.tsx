import { useLingui } from '@lingui/react/macro';
import { availableGroupActions, canRenameMember, isRedacted, memberName, memberRemovalRefusal } from '@split-pay/shared';
import { useQuery } from '@tanstack/react-query';
import { randomUUID } from 'expo-crypto';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { TextInput } from '@/components/text-input';
import { Button } from '@/components/button';
import { GroupNotFound } from '@/components/group-not-found';
import { ReportLink } from '@/components/report-link';
import { myMemberId } from '@/features/entries/conversation';
import { useRemoveMember } from '@/features/groups/group-lifecycle-query';
import { reportablePhoto } from '@/features/moderation/moderation';
import { groupAvatarPhotosQuery } from '@/features/moderation/moderation-query';
import { RemovedAfterReportNotice } from '@/features/moderation/removed-after-report-notice';
import { parseMemberName } from '@/features/groups/member-form';
import { type GroupDetailData, groupQuery, useAddMember, useRenameMember } from '@/features/groups/groups-query';
import { groupAvatarsQuery } from '@/features/photos/photos-query';
import { useLocale } from '@/i18n/locale-provider';
import { authClient } from '@/lib/auth-client';
import { closeSheet } from '@/lib/close-sheet';
import { confirmAction } from '@/lib/confirm';

/**
 * Sheet from Group info: adds a member without an account (no `memberId`) or
 * renames one (`memberId`). ADR-0007, ADR-0008. A member I may not rename
 * (someone else's account, or any member of an archived group) gets
 * "Usuń z grupy", "Zgłoś osobę" and, with a profile photo, "Zgłoś zdjęcie
 * profilowe" instead (#220, #243, ADR-0032); a member without an account,
 * "Zgłoś osobę" under the form. Neither in a local group (ADR-0021).
 */
export default function MemberSheet() {
  const { theme } = useUnistyles();
  const { groupId, memberId } = useLocalSearchParams<{ groupId: string; memberId?: string }>();
  const group = useQuery(groupQuery(groupId));

  if (group.isPending) return <ActivityIndicator style={styles.loading} color={theme.colors.primary} />;
  if (group.isError) return <GroupNotFound error={group.error} onRetry={() => void group.refetch()} />;
  return <MemberSheetContent key={memberId ?? 'new'} group={group.data} memberId={memberId} />;
}

function MemberSheetContent({ group, memberId }: { group: GroupDetailData; memberId: string | undefined }) {
  const userId = authClient.useSession().data?.user.id;
  const member = memberId ? group.members.find((m) => m.id === memberId) : undefined;
  // As Group info decides (`memberRows`): while the session loads, only members without an account.
  const renamable =
    !member || group.local || (userId === undefined ? member.userId === null : canRenameMember(member, userId));
  if (member && (!renamable || group.archivedAt !== null)) return <MemberActions group={group} memberId={member.id} />;
  return <MemberForm group={group} memberId={memberId} />;
}

/** Opens "Zgłoś osobę" in place of this sheet; `null` when the member cannot be reported (me, a local group). */
function useReportMember(group: GroupDetailData, memberId: string | undefined) {
  const userId = authClient.useSession().data?.user.id;
  if (!memberId || !availableGroupActions(group).reporting) return null;
  if (memberId === myMemberId(group, userId)) return null;
  return () => router.replace({ pathname: '/report', params: { kind: 'member', groupId: group.id, memberId } });
}

/**
 * Another member I cannot rename: for someone else's account (not the
 * owner's, not in an archived group), "Usuń z grupy" with a confirmation, then
 * the report links. Removal is not a ban: the member stays, without an account.
 */
function MemberActions({ group, memberId }: { group: GroupDetailData; memberId: string }) {
  const { t } = useLingui();
  const { locale } = useLocale();
  const userId = authClient.useSession().data?.user.id;
  const remove = useRemoveMember(group.id);
  const report = useReportMember(group, memberId);
  const avatarPhotos = useQuery(groupAvatarPhotosQuery(group.id)).data;
  const avatarRemovedByReport = useQuery({
    ...groupAvatarsQuery(group.id),
    select: (data) => data.removedByReport.includes(memberId),
  }).data;
  const member = group.members.find((m) => m.id === memberId);
  if (!member) return null;
  const name = memberName(member, locale);
  const me = myMemberId(group, userId);
  const photoId = reportablePhoto(avatarPhotos, { id: member.id, isMe: member.id === me });
  const removable =
    availableGroupActions(group).reporting &&
    group.archivedAt === null &&
    me !== null &&
    memberRemovalRefusal(group, member, me) === null;

  const confirmRemove = async () => {
    const confirmed = await confirmAction({
      title: t`Usunąć ${name} z grupy?`,
      message: t`${name} straci dostęp do grupy. Zostanie w niej pod tym samym imieniem jako osoba bez konta, a wpisy i salda się nie zmienią. Może wrócić przez link grupy, dopóki go nie unieważnisz.`,
      confirmLabel: t`Usuń z grupy`,
      cancelLabel: t`Anuluj`,
    });
    if (confirmed) remove.mutate(member.id, { onSuccess: closeSheet });
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{name}</Text>
      {isRedacted(member.displayName) ? <RemovedAfterReportNotice /> : null}
      {avatarRemovedByReport ? <RemovedAfterReportNotice content="avatar" /> : null}
      {removable ? (
        <>
          <Button variant="destructive" label={t`Usuń z grupy`} loading={remove.isPending} onPress={() => void confirmRemove()} />
          <Text style={styles.hint}>{t`Osoba zostanie w grupie bez konta, z tymi samymi wpisami i saldem.`}</Text>
        </>
      ) : null}
      {remove.isError ? <Text style={styles.error}>{t`Nie udało się usunąć osoby z grupy. Spróbuj ponownie.`}</Text> : null}
      <Button variant="tertiary" label={t`Zamknij`} onPress={closeSheet} />
      {report ? <ReportLink label={t`Zgłoś osobę`} onPress={report} /> : null}
      {photoId ? (
        <ReportLink
          label={t`Zgłoś zdjęcie profilowe`}
          onPress={() => router.replace({ pathname: '/report', params: { kind: 'photo', photoId } })}
        />
      ) : null}
    </View>
  );
}

function MemberForm({ group, memberId }: { group: GroupDetailData; memberId: string | undefined }) {
  const { t } = useLingui();
  const { theme } = useUnistyles();
  const existing = memberId ? group.members.find((m) => m.id === memberId) : undefined;
  // One id per form: a retry after a lost response cannot add the member twice.
  const [id] = useState(() => randomUUID());
  // A removed (ADR-0019) or redacted name starts empty: renaming replaces the marker with a name.
  const currentName = existing?.displayName ?? null;
  const [name, setName] = useState(currentName === null || isRedacted(currentName) ? '' : currentName);
  const [invalid, setInvalid] = useState(false);
  const report = useReportMember(group, existing?.id);
  const addMember = useAddMember(group.id);
  const renameMember = useRenameMember(group.id);
  const mutation = existing ? renameMember : addMember;

  if (memberId && !existing) {
    return (
      <View style={styles.container}>
        <Text style={styles.text}>{t`Tej osoby nie ma już w grupie.`}</Text>
        <Button variant="tertiary" label={t`Zamknij`} onPress={closeSheet} />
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

  return (
    <View style={styles.container}>
      <Text style={styles.title}>
        {existing ? t`Zmień imię` : claiming ? t`Dodaj osobę bez konta` : t`Dodaj osobę`}
      </Text>
      {/* Nobody can claim a member of a local group (ADR-0021). */}
      {existing && isRedacted(existing.displayName) ? <RemovedAfterReportNotice /> : null}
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
      <Button variant="tertiary" label={t`Anuluj`} onPress={closeSheet} />
      {report ? <ReportLink label={t`Zgłoś osobę`} onPress={report} /> : null}
    </View>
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
