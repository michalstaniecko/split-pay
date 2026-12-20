import { useLingui } from '@lingui/react/macro';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { Button } from '@/components/button';
import { useRevokeGroupLink } from './group-link-query';
import { GroupSharePanel } from './group-share-panel';

/**
 * The group link section of Group info (ADR-0009, ADR-0017): the share panel
 * (QR code, URL, copy, send invite) plus revoking (any member).
 */
export function GroupLinkSection({ groupId, groupName }: { groupId: string; groupName: string }) {
  const { t } = useLingui();
  const revoke = useRevokeGroupLink(groupId);
  const [confirming, setConfirming] = useState(false);
  const confirmRevoke = () =>
    revoke.mutate(undefined, {
      onSuccess: () => setConfirming(false),
    });

  return (
    <GroupSharePanel groupId={groupId} groupName={groupName}>
      {confirming ? (
        <View style={styles.confirm}>
          <Text style={styles.muted}>{t`Stary link i kod QR przestaną działać. Osoby w grupie zostają.`}</Text>
          <Button label={t`Unieważnij i utwórz nowy`} loading={revoke.isPending} onPress={confirmRevoke} />
          <Button variant="tertiary" label={t`Anuluj`} onPress={() => setConfirming(false)} />
          {revoke.isError ? <Text style={styles.error}>{t`Nie udało się unieważnić linku.`}</Text> : null}
        </View>
      ) : (
        <Button variant="destructive" label={t`Unieważnij link`} onPress={() => setConfirming(true)} />
      )}
    </GroupSharePanel>
  );
}

const styles = StyleSheet.create((theme) => ({
  muted: {
    fontSize: theme.font.sizeSm,
    color: theme.colors.textMuted,
  },
  confirm: {
    gap: theme.space(2),
  },
  error: {
    fontSize: theme.font.sizeSm,
    color: theme.colors.negative,
  },
}));
