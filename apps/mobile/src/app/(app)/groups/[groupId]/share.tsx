import { useLingui } from '@lingui/react/macro';
import { availableGroupActions } from '@split-pay/shared';
import { useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, ScrollView, Text } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { Button } from '@/components/button';
import { GroupNotFound } from '@/components/group-not-found';
import { canShareLinks } from '@/features/group-link/group-link';
import { GroupSharePanel } from '@/features/group-link/group-share-panel';
import { useGroup } from '@/features/groups/groups-query';
import { closeSheet } from '@/lib/close-sheet';

/**
 * The share sheet, opened from the Conversation header (#148): the group
 * link's QR code, URL, copy and "Wyślij zaproszenie". Revoking stays in Group info.
 */
export default function GroupShareSheet() {
  const { t } = useLingui();
  const { theme } = useUnistyles();
  const { groupId } = useLocalSearchParams<{ groupId: string }>();
  const group = useGroup(groupId);

  if (group.isPending) return <ActivityIndicator style={styles.content} color={theme.colors.primary} />;
  if (group.isError) return <GroupNotFound error={group.error} onRetry={() => void group.refetch()} />;
  // Opened directly (web) for a group that has no group link to share.
  const shareable = availableGroupActions(group.data).groupLink && canShareLinks(group.data);

  return (
    <ScrollView nestedScrollEnabled contentContainerStyle={styles.content}>
      <Text style={styles.heading} accessibilityRole="header">
        {t`Zaproś do grupy „${group.data.name}”`}
      </Text>
      {shareable ? (
        <GroupSharePanel groupId={group.data.id} groupName={group.data.name} />
      ) : (
        <Text style={styles.muted}>{t`Do tej grupy nie można zaprosić przez link.`}</Text>
      )}
      <Button variant="secondary" label={t`Zamknij`} onPress={closeSheet} />
    </ScrollView>
  );
}

const styles = StyleSheet.create((theme) => ({
  content: {
    gap: theme.space(3),
    padding: theme.space(4),
    paddingTop: theme.space(6),
    paddingBottom: theme.space(10),
    backgroundColor: theme.colors.background,
  },
  heading: {
    fontSize: theme.font.sizeLg,
    fontWeight: theme.font.weightBold,
    color: theme.colors.text,
  },
  muted: {
    fontSize: theme.font.sizeSm,
    color: theme.colors.textMuted,
  },
}));
