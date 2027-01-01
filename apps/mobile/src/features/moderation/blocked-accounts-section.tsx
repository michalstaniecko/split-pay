import { useLingui } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { Text, View } from 'react-native';
import { Button } from '@/components/button';
import { AdminListStatus } from './admin-list-status';
import { adminStyles } from './admin-styles';
import { blockedAccountsQuery, useAdminActions } from './moderation-query';

/** Blocked accounts (#48): unblock one, or open its entries in the admin action log. */
export function BlockedAccountsSection({ onShowInLog }: { onShowInLog: (accountId: string) => void }) {
  const { t } = useLingui();
  const blocked = useQuery(blockedAccountsQuery());
  const { unblock } = useAdminActions();
  return (
    <>
      <AdminListStatus
        query={blocked}
        empty={blocked.data?.length === 0}
        emptyText={t`Brak zablokowanych kont.`}
        errorText={t`Nie udało się wczytać zablokowanych kont.`}
      />
      {blocked.data?.map((account) => (
        <View key={account.id} style={adminStyles.card}>
          <Text style={adminStyles.text} selectable>
            {account.email}
          </Text>
          {account.reason ? <Text style={adminStyles.muted}>{account.reason}</Text> : null}
          <Button
            variant="secondary"
            label={t`Odblokuj`}
            loading={unblock.isPending && unblock.variables === account.id}
            onPress={() => unblock.mutate(account.id)}
          />
          <Button variant="tertiary" label={t`Pokaż w dzienniku`} onPress={() => onShowInLog(account.id)} />
        </View>
      ))}
    </>
  );
}
