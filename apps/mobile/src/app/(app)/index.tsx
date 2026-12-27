import { useLingui } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { Button } from '@/components/button';
import { GroupAvatar } from '@/components/group-avatar';
import { Icon } from '@/components/icon';
import { AdBanner } from '@/features/ads/ad-banner';
import { InboxNotices } from '@/features/app-notices/inbox-notices';
import { bannerLabel } from '@/features/balances/balance-label';
import { balanceState } from '@/features/balances/balances';
import { InboxRowBalance } from '@/features/balances/inbox-row-balance';
import { unsupportedEntryText } from '@/features/entries/unsupported-entry-text';
import { inboxSections } from '@/features/groups/group-lifecycle';
import { useGroupUnread } from '@/features/groups/group-unread-store';
import { type GroupListItem, groupsQuery } from '@/features/groups/groups-query';
import { LocalGroupBadge } from '@/features/offline/local-data-notice';
import { OfflineBanner } from '@/features/offline/offline-banner';
import { InboxPeople } from '@/features/people/inbox-people';
import { useRefreshPeople } from '@/features/people/people-query';
import { InboxSearchField } from '@/features/search/inbox-search-field';
import { InboxSearchResults } from '@/features/search/inbox-search-results';
import { useFormatters } from '@/i18n/use-formatters';
import { authClient } from '@/lib/auth-client';
import { usePullToRefresh } from '@/lib/use-pull-to-refresh';
import { useRefreshOnFocus } from '@/lib/use-refresh-on-focus';

/**
 * Inbox (home): my groups, most recent activity first (ADR-0017). Signed out,
 * the local groups on this device under a sign-in banner (ADR-0021).
 */
export default function InboxScreen() {
  const { t } = useLingui();
  const { theme } = useUnistyles();
  const insets = useSafeAreaInsets();
  const signedIn = !!authClient.useSession().data;
  const groups = useQuery(groupsQuery());
  useRefreshOnFocus(groups.refetch);
  const refreshPeople = useRefreshPeople();
  const { refetch: refetchGroups } = groups;
  const refreshInbox = useCallback(
    () => Promise.all([refetchGroups(), refreshPeople()]),
    [refetchGroups, refreshPeople],
  );
  const pull = usePullToRefresh(refreshInbox);
  const [query, setQuery] = useState('');
  // The banner's laid-out height (ad + bottom inset; 0 while collapsed or absent) lifts "Nowy".
  const [bannerHeight, setBannerHeight] = useState(0);

  // Both options in "Nowy" work signed out too: each creates a local group (ADR-0021).
  const openNew = () => router.push('/new');

  return (
    <View style={styles.container}>
      {signedIn ? (
        <OfflineBanner />
      ) : (
        <Pressable
          accessibilityRole="link"
          onPress={() => router.push('/sign-in')}
          style={({ pressed }) => [styles.signInBanner, pressed && styles.pressed]}>
          <Text style={styles.signInLabel}>{t`Zaloguj się, by zapraszać znajomych`}</Text>
        </Pressable>
      )}
      <InboxNotices />
      <InboxSearchField value={query} onChange={setQuery} />
      {query.trim() !== '' ? (
        <InboxSearchResults query={query} />
      ) : groups.isPending ? (
        <ActivityIndicator style={styles.center} color={theme.colors.primary} />
      ) : groups.isError ? (
        <View style={styles.center}>
          <Text style={styles.muted}>{t`Nie udało się wczytać grup.`}</Text>
          <Button variant="secondary" label={t`Spróbuj ponownie`} onPress={() => void groups.refetch()} />
        </View>
      ) : (
        <FlatList
          data={inboxSections(groups.data).active}
          keyExtractor={(group) => group.id}
          renderItem={({ item }) => <InboxRow group={item} />}
          contentContainerStyle={groups.data.length === 0 ? styles.emptyContainer : styles.list}
          ListHeaderComponent={signedIn ? <InboxPeople /> : undefined}
          ListEmptyComponent={
            groups.data.length === 0 ? (
              <View style={styles.empty}>
                <Text style={styles.emptyTitle}>{t`Nie masz jeszcze grup`}</Text>
                <Text style={styles.muted}>{t`Utwórz grupę dla wyjazdu, mieszkania albo jednego rachunku.`}</Text>
              </View>
            ) : undefined
          }
          ListFooterComponent={<ArchivedSection groups={inboxSections(groups.data).archived} />}
          refreshControl={
            <RefreshControl
              refreshing={pull.refreshing}
              onRefresh={pull.onRefresh}
              tintColor={theme.colors.primary}
            />
          }
        />
      )}
      {/* In normal flow below the list: the list's viewport shrinks from the bottom, so nothing at the top moves. */}
      <View onLayout={(event) => setBannerHeight(event.nativeEvent.layout.height)}>
        <AdBanner placement="inbox" />
      </View>
      <Pressable
        accessibilityRole="button"
        onPress={openNew}
        style={({ pressed }) => [
          styles.newButton,
          { bottom: Math.max(insets.bottom, bannerHeight) + theme.space(4) },
          pressed && styles.pressed,
        ]}>
        <Text style={styles.newLabel}>{t`Nowy`}</Text>
      </Pressable>
    </View>
  );
}

/** Archived groups at the bottom of the inbox, collapsed until tapped (SPEC "Inbox"). */
function ArchivedSection({ groups }: { groups: GroupListItem[] }) {
  const { t } = useLingui();
  const { theme } = useUnistyles();
  const [expanded, setExpanded] = useState(false);
  if (groups.length === 0) return null;
  const count = groups.length;
  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        onPress={() => setExpanded((e) => !e)}
        style={({ pressed }) => [styles.archivedHeader, pressed && styles.pressed]}>
        <Text style={styles.archivedTitle}>{t`Zarchiwizowane`}</Text>
        <View style={styles.archivedCount}>
          <Text style={styles.preview}>{count}</Text>
          <Icon name={expanded ? 'ChevronDown' : 'ChevronRight'} size={theme.font.sizeSm} color={theme.colors.textMuted} />
        </View>
      </Pressable>
      {expanded ? groups.map((group) => <InboxRow key={group.id} group={group} />) : null}
    </View>
  );
}

function InboxRow({ group }: { group: GroupListItem }) {
  const { t } = useLingui();
  const format = useFormatters();
  const dates =
    group.startDate && group.endDate ? `${format.date(group.startDate)} – ${format.date(group.endDate)}` : null;
  // The most recently added entry (API `lastEntry`).
  const last = group.lastEntry;
  // Bold with a dot when others added entries since I last opened it here; no counters (#40).
  const unread = useGroupUnread(group.id, group.lastEntryByOthersAt);
  const preview = !last
    ? (dates ?? t`Brak wpisów`)
    : last.kind === 'unsupported'
      ? unsupportedEntryText()
      : `${last.title ?? t`Spłata`} · ${format.amount(last.amount, last.currency)}`;
  const rowLabel = [
    unread ? t`${group.name}, nowe wpisy. ${preview}` : `${group.name}. ${preview}`,
    group.myBalance === null
      ? null
      : bannerLabel(balanceState(group.myBalance), { baseCurrency: group.baseCurrency, spokenAmount: format.spokenAmount }),
    group.local ? t`Tylko na tym telefonie` : null,
  ]
    .filter((part) => part !== null)
    .join('. ');
  return (
    // Not `<Link asChild>`: its Slot spreads the child's style as an object, which drops this
    // `({ pressed }) => …` style function and leaves the row unstyled.
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={rowLabel}
      onPress={() => router.push({ pathname: '/groups/[groupId]', params: { groupId: group.id } })}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      <GroupAvatar emoji={group.emoji} color={group.color} />
      <View style={styles.rowText}>
        <View style={styles.nameLine}>
          <Text style={[styles.name, unread && styles.unreadText]} numberOfLines={1}>
            {group.name}
          </Text>
          {unread ? <View style={styles.unreadDot} /> : null}
        </View>
        <Text style={[styles.preview, unread && styles.unreadPreview]} numberOfLines={1}>
          {preview}
        </Text>
        {group.local ? <LocalGroupBadge /> : null}
      </View>
      {group.myBalance === null ? null : <InboxRowBalance balance={group.myBalance} baseCurrency={group.baseCurrency} />}
    </Pressable>
  );
}

const styles = StyleSheet.create((theme) => ({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.space(3),
    padding: theme.space(6),
  },
  list: {
    paddingBottom: theme.space(24),
  },
  emptyContainer: {
    flexGrow: 1,
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.space(2),
    padding: theme.space(6),
  },
  emptyTitle: {
    fontSize: theme.font.sizeLg,
    fontWeight: theme.font.weightBold,
    color: theme.colors.text,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space(3),
    paddingVertical: theme.space(3),
    paddingHorizontal: theme.space(4),
  },
  rowText: {
    flex: 1,
    gap: theme.space(1),
  },
  nameLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space(2),
  },
  name: {
    flexShrink: 1,
    fontSize: theme.font.sizeMd,
    fontWeight: '500',
    color: theme.colors.text,
  },
  unreadText: {
    fontWeight: theme.font.weightBold,
  },
  unreadPreview: {
    fontWeight: theme.font.weightBold,
    color: theme.colors.text,
  },
  unreadDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: theme.colors.primary,
  },
  muted: {
    fontSize: theme.font.sizeSm,
    color: theme.colors.textMuted,
    textAlign: 'center',
  },
  preview: {
    fontSize: theme.font.sizeSm,
    color: theme.colors.textMuted,
  },
  pressed: {
    opacity: 0.6,
  },
  archivedCount: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space(1),
  },
  archivedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 44,
    marginTop: theme.space(4),
    paddingHorizontal: theme.space(4),
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  archivedTitle: {
    fontSize: theme.font.sizeSm,
    fontWeight: theme.font.weightBold,
    color: theme.colors.textMuted,
  },
  signInBanner: {
    minHeight: 44,
    justifyContent: 'center',
    paddingVertical: theme.space(2),
    paddingHorizontal: theme.space(4),
    backgroundColor: theme.colors.surface,
  },
  signInLabel: {
    fontSize: theme.font.sizeSm,
    fontWeight: theme.font.weightBold,
    color: theme.colors.primary,
    textAlign: 'center',
  },
  newButton: {
    position: 'absolute',
    end: theme.space(4),
    paddingVertical: theme.space(3),
    paddingHorizontal: theme.space(6),
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.primary,
  },
  newLabel: {
    fontSize: theme.font.sizeMd,
    fontWeight: theme.font.weightBold,
    color: theme.colors.onPrimary,
  },
}));
