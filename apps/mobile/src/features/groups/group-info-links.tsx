import { plural } from '@lingui/core/macro';
import { useLingui } from '@lingui/react/macro';
import { availableGroupActions } from '@split-pay/shared';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { ListGroup } from '@/components/list-group';
import { ListRow } from '@/components/list-row';
import { canShareLinks } from '@/features/group-link/group-link';
import { historyQuery } from '@/features/history/history-query';
import { useRefreshOnFocus } from '@/lib/use-refresh-on-focus';
import type { GroupDetail } from './groups-query';

type GroupInfoSubpage = '/groups/[groupId]/link' | '/groups/[groupId]/stats' | '/groups/[groupId]/history';

/**
 * Group info → the rows that open a subpage (#243): the group link (not in an
 * archived group, nobody can join it), Stats and the change history. A local
 * group (ADR-0021) has none of them, so the whole group disappears.
 */
export function GroupInfoLinks({ group }: { group: GroupDetail }) {
  const { t } = useLingui();
  const actions = availableGroupActions(group);
  const open = (pathname: GroupInfoSubpage) => () => router.push({ pathname, params: { groupId: group.id } });
  return (
    <ListGroup>
      {actions.groupLink && canShareLinks(group) ? (
        <ListRow kind="link" label={t`Link grupy`} value={t`Aktywny`} onPress={open('/groups/[groupId]/link')} />
      ) : null}
      {actions.stats ? <ListRow kind="link" label={t`Statystyki`} onPress={open('/groups/[groupId]/stats')} /> : null}
      {actions.changeHistory ? <HistoryRow groupId={group.id} onPress={open('/groups/[groupId]/history')} /> : null}
    </ListGroup>
  );
}

function HistoryRow({ groupId, onPress }: { groupId: string; onPress: () => void }) {
  const { t } = useLingui();
  const history = useQuery(historyQuery(groupId));
  useRefreshOnFocus(history.refetch);
  const count = history.data?.length;
  return (
    <ListRow
      kind="link"
      label={t`Historia zmian`}
      value={
        count === undefined
          ? undefined
          : t`${plural(count, { one: '# zmiana', few: '# zmiany', many: '# zmian', other: '# zmiany' })}`
      }
      onPress={onPress}
    />
  );
}
