import { useLocalSearchParams } from 'expo-router';
import { ActivityIndicator } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { GroupNotFound } from '@/components/group-not-found';
import { Section } from '@/components/section';
import { SettingsPage } from '@/components/settings-page';
import { GroupLinkSection } from '@/features/group-link/group-link-section';
import { useGroup } from '@/features/groups/groups-query';

/** Group info → Link grupy: share the group link, or revoke it (ADR-0009, ADR-0017). */
export default function GroupLinkScreen() {
  const { theme } = useUnistyles();
  const { groupId } = useLocalSearchParams<{ groupId: string }>();
  const group = useGroup(groupId);

  if (group.isPending) return <ActivityIndicator style={styles.loading} color={theme.colors.primary} />;
  if (group.isError) return <GroupNotFound error={group.error} onRetry={() => void group.refetch()} />;
  return (
    <SettingsPage>
      <Section>
        <GroupLinkSection groupId={group.data.id} groupName={group.data.name} />
      </Section>
    </SettingsPage>
  );
}

const styles = StyleSheet.create((theme) => ({
  loading: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
}));
