import { useLingui } from '@lingui/react/macro';
import { availableGroupActions, canDeleteGroup } from '@split-pay/shared';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Alert, Text, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { Button } from '@/components/button';
import { ReportLink } from '@/components/report-link';
import { balancesQuery } from '@/features/balances/balances-query';
import { myMemberId } from '@/features/entries/conversation';
import { useFormatters } from '@/i18n/use-formatters';
import { authClient } from '@/lib/auth-client';
import { goToInbox } from '@/lib/go-to-inbox';
import { leaveState } from './group-lifecycle';
import { useDeleteGroup, useLeaveGroup, useSetGroupArchived } from './group-lifecycle-query';
import type { GroupDetail } from './groups-query';

/**
 * The bottom of Group info (SPEC "Group and account lifecycle"), one card
 * (#243): archive / unarchive (any member), "Opuść grupę" (blocked with a
 * warning while my balance isn't zero) and permanent deletion (owner only,
 * with confirmation). Below the card, last, "Zgłoś grupę" (#220, its name and
 * emoji to the admins). A local group (ADR-0021) can only be deleted — by
 * anyone holding the phone, at once and without undo.
 */
export function GroupLifecycleSection({ group }: { group: GroupDetail }) {
  const { t } = useLingui();
  const format = useFormatters();
  const { data: session } = authClient.useSession();
  const userId = session?.user.id;
  const me = myMemberId(group, userId);
  const balances = useQuery(balancesQuery(group.id));
  const { canLeave, balance } = leaveState(balances.data, me);
  const leave = useLeaveGroup(group.id);
  const archive = useSetGroupArchived(group.id);
  const remove = useDeleteGroup(group.id);
  const archived = group.archivedAt !== null;
  const actions = availableGroupActions(group);
  // Without an owner (a local group), whoever holds the phone may delete it.
  const mayDelete = !actions.ownership || (userId !== undefined && canDeleteGroup(group, group.members, userId));
  const { name } = group;
  // Same predicate as `mayDelete`: an owned (synced) group disappears for every
  // member; one without an owner (a local group, ADR-0021) from this phone only.
  const deleteCopy = actions.ownership
    ? {
        action: t`Usuń grupę na zawsze`,
        title: t`Usunąć grupę „${name}” na zawsze?`,
        message: t`Wszystkie wpisy i salda znikną dla wszystkich członków. Tego nie da się cofnąć.`,
        confirm: t`Usuń na zawsze`,
      }
    : {
        action: t`Usuń grupę`,
        title: t`Usunąć grupę „${name}”?`,
        message: t`Grupa, jej członkowie i wszystkie wpisy znikną z tego telefonu. Tego nie da się cofnąć.`,
        confirm: t`Usuń grupę`,
      };

  const confirmLeave = () =>
    Alert.alert(t`Opuścić grupę „${name}”?`, t`Grupa zniknie z Twojej listy. Twoje wpisy zostaną w grupie.`, [
      { text: t`Anuluj`, style: 'cancel' },
      {
        text: t`Opuść grupę`,
        style: 'destructive',
        onPress: () =>
          leave.mutate(undefined, {
            onSuccess: goToInbox,
            onError: () => Alert.alert(t`Nie udało się opuścić grupy.`),
          }),
      },
    ]);
  const confirmDelete = () =>
    Alert.alert(deleteCopy.title, deleteCopy.message, [
      { text: t`Anuluj`, style: 'cancel' },
      {
        text: deleteCopy.confirm,
        style: 'destructive',
        onPress: () =>
          remove.mutate(undefined, {
            onSuccess: goToInbox,
            onError: () => Alert.alert(t`Nie udało się usunąć grupy.`),
          }),
      },
    ]);

  const balanceText = balance === null ? '' : format.amount(balance, group.baseCurrency);
  const leaveWarning =
    balances.isPending || canLeave ? null : t`Nie możesz opuścić grupy, dopóki Twoje saldo nie wynosi zero (teraz ${balanceText}). Najpierw się rozlicz.`;

  return (
    <View style={styles.container}>
      <View style={styles.block}>
        {actions.archiving ? (
          <View style={styles.action}>
            <Button
              variant="secondary"
              label={archived ? t`Przywróć z archiwum` : t`Archiwizuj grupę`}
              disabled={archive.isPending}
              onPress={() => archive.mutate(!archived)}
            />
            <Text style={styles.hint}>
              {archived
                ? t`Grupa jest tylko do odczytu. Przywróć ją, żeby coś zmienić.`
                : t`Grupa stanie się tylko do odczytu: nikt nie doda, nie zmieni ani nie usunie wpisów.`}
            </Text>
            {archive.isError ? <Text style={styles.warning}>{t`Nie udało się zapisać. Spróbuj ponownie.`}</Text> : null}
          </View>
        ) : null}
        {actions.leaving ? (
          <View style={styles.action}>
            <Button
              variant="destructive"
              label={t`Opuść grupę`}
              disabled={!canLeave || leave.isPending}
              onPress={confirmLeave}
            />
            {leaveWarning ? <Text style={styles.warning}>{leaveWarning}</Text> : null}
          </View>
        ) : null}
        {mayDelete ? (
          <Button variant="destructive" label={deleteCopy.action} disabled={remove.isPending} onPress={confirmDelete} />
        ) : null}
      </View>
      {actions.reporting ? (
        <ReportLink
          label={t`Zgłoś grupę`}
          onPress={() => router.push({ pathname: '/report', params: { kind: 'group', groupId: group.id } })}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  container: {
    gap: theme.space(3),
  },
  block: {
    gap: theme.space(4),
    padding: theme.space(4),
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.surface,
  },
  action: {
    gap: theme.space(2),
  },
  hint: {
    fontSize: theme.font.sizeSm,
    color: theme.colors.textMuted,
  },
  warning: {
    fontSize: theme.font.sizeSm,
    color: theme.colors.negative,
  },
}));
