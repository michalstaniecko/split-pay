import { useLingui } from '@lingui/react/macro';
import { FlashList, type FlashListRef } from '@shopify/flash-list';
import { availableGroupActions, type Entry, linkedExpenseOf, type LocalDate } from '@split-pay/shared';
import { useQuery } from '@tanstack/react-query';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useHeaderHeight } from 'expo-router/react-navigation';
import * as Clipboard from 'expo-clipboard';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  ActivityIndicator,
  Alert,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Pressable,
  Text,
  View,
} from 'react-native';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { GroupAvatar } from '@/components/group-avatar';
import { Icon } from '@/components/icon';
import { GroupNotFound } from '@/components/group-not-found';
import { BalanceBanner } from '@/features/balances/balance-banner';
import { ClaimMessage } from '@/features/claims/claim-messages';
import { type Claim, claimsQuery } from '@/features/claims/claims-query';
import { Composer } from '@/features/entries/composer';
import {
  type ConversationItem,
  conversationItems,
  myMemberId as findMyMemberId,
  newestAddedEntry,
} from '@/features/entries/conversation';
import { dayStripDays } from '@/features/entries/day-strip';
import { DayStrip } from '@/features/entries/day-strip-modal';
import { entriesQuery, useDeleteEntry, useRestoreEntry } from '@/features/entries/entries-query';
import { EntryActionsMenu } from '@/features/entries/entry-actions-menu';
import { DaySeparator, EntryBubble } from '@/features/entries/entry-bubble';
import { useEntryConflicts } from '@/features/entries/entry-conflicts';
import {
  amountForClipboard,
  type EntryAction,
  editScreen,
  entryActions,
  versionConflictEntry,
} from '@/features/entries/entry-edit';
import { knownEntries, type ReceivedEntry } from '@/features/entries/received-entry';
import { UndoSnackbar } from '@/features/entries/undo-snackbar';
import { UnsupportedEntryMessage } from '@/features/entries/unsupported-entry-message';
import { canShareLinks } from '@/features/group-link/group-link';
import { useMarkGroupSeen } from '@/features/groups/group-unread-store';
import { AddPeopleBanner } from '@/features/groups/add-people-banner';
import { showsAddPeopleBanner } from '@/features/groups/add-people';
import { type GroupDetail, useGroup } from '@/features/groups/groups-query';
import { groupAvatarsQuery, receiptsQuery } from '@/features/photos/photos-query';
import { useFocusedEntry } from '@/features/notifications/use-focused-entry';
import { OfflineBanner } from '@/features/offline/offline-banner';
import { OutboxBlockedError } from '@/features/offline/offline-changes';
import { useOutboxState } from '@/features/offline/outbox-query';
import { useIsOnline } from '@/features/offline/use-offline-sync';
import { SettlementSystemMessage } from '@/features/settlements/settlement-system-message';
import { useLocale } from '@/i18n/locale-provider';
import { authClient } from '@/lib/auth-client';
import { useRefreshOnFocus } from '@/lib/use-refresh-on-focus';

/** How long a just-added entry stays highlighted. */
const HIGHLIGHT_MS = 2000;

/**
 * Group screen = the Conversation (ADR-0017): entries as bubbles from their
 * payers by entry date, sticky day separators with the daily total, the
 * composer at the bottom, the balance banner on top (or, while I am the only
 * member, the "add people" banner, #150). The header (emoji +
 * name) and the "more" button open Group info; the share button (synced groups
 * only) opens the share sheet with the group link.
 * Long-press on a bubble or a settlement: Edytuj, Usuń (with a "Cofnij" snackbar), Historia,
 * Kopiuj kwotę (#11).
 */
export default function ConversationScreen() {
  const { t } = useLingui();
  const { theme } = useUnistyles();
  // `entryId`: opened from a notification — scroll to that bubble and highlight it.
  const { groupId, entryId } = useLocalSearchParams<{ groupId: string; entryId?: string }>();
  const group = useGroup(groupId);
  const entries = useQuery(entriesQuery(groupId));
  const claims = useQuery(claimsQuery(groupId));
  useRefreshOnFocus(group.refetch);
  useRefreshOnFocus(entries.refetch);
  useRefreshOnFocus(claims.refetch);
  // Clears the inbox unread marker (#40).
  useMarkGroupSeen(groupId, entries.data);
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const session = authClient.useSession();
  const me = group.data ? findMyMemberId(group.data, session.data?.user.id) : null;

  // A refetch that fails keeps the old data: no header actions for a group I lost access to (#220).
  const shown = group.isError ? undefined : group.data;
  const openInfo = () => router.push({ pathname: '/groups/[groupId]/info', params: { groupId } });
  const openShare = () => router.push({ pathname: '/groups/[groupId]/share', params: { groupId } });

  return (
    <View style={styles.container}>
      <Stack.Screen
        options={{
          headerTitle: () =>
            shown ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t`${shown.name}, informacje o grupie`}
                onPress={openInfo}
                style={styles.title}>
                <GroupAvatar emoji={shown.emoji} color={shown.color} size={32} />
                <Text style={styles.titleText} numberOfLines={1}>
                  {shown.name}
                </Text>
              </Pressable>
            ) : null,
          headerRight: () =>
            shown ? (
              <View style={styles.headerButtons}>
                {/* A local group has no group link (ADR-0021); an archived one is closed to joining. */}
                {availableGroupActions(shown).groupLink && canShareLinks(shown) ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t`Zaproś do grupy`}
                    onPress={openShare}
                    style={styles.more}>
                    <Icon name="Share2" size={theme.font.sizeLg} />
                  </Pressable>
                ) : null}
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t`Informacje o grupie`}
                  onPress={openInfo}
                  style={styles.more}>
                  <Icon name="Ellipsis" size={theme.font.sizeLg} />
                </Pressable>
              </View>
            ) : null,
        }}
      />
      {group.isPending ? (
        <ActivityIndicator style={styles.center} color={theme.colors.primary} />
      ) : group.isError ? (
        <GroupNotFound error={group.error} onRetry={() => void group.refetch()} />
      ) : (
        // Keyboard Controller's view, not React Native's, on both platforms: edge-to-edge Android
        // does not resize the window for the keyboard, so React Native's would leave the composer
        // under it (#205). The offset is the measured header height above this view minus the
        // composer's bottom safe-area padding, which goes under the keyboard, so the composer sits
        // right on top of it. `automaticOffset` misses the header on Android.
        <KeyboardAvoidingView
          style={styles.container}
          behavior="padding"
          keyboardVerticalOffset={headerHeight - insets.bottom}>
          <OfflineBanner />
          {showsAddPeopleBanner(group.data) ? (
            <AddPeopleBanner
              onPress={() => router.push({ pathname: '/groups/[groupId]/add-people', params: { groupId } })}
            />
          ) : (
            <BalanceBanner groupId={groupId} myMemberId={me} />
          )}
          {entries.isPending ? (
            <ActivityIndicator style={styles.center} color={theme.colors.primary} />
          ) : entries.isError ? (
            <View style={styles.center}>
              <Text style={styles.muted}>{t`Nie udało się wczytać wpisów.`}</Text>
              <Pressable accessibilityRole="button" onPress={() => void entries.refetch()}>
                <Text style={styles.link}>{t`Spróbuj ponownie`}</Text>
              </Pressable>
            </View>
          ) : (
            <Conversation
              group={group.data}
              entries={entries.data}
              claims={claims.data ?? []}
              me={me}
              focusEntryId={entryId}
            />
          )}
          {group.data.archivedAt === null ? (
            <Composer
              group={group.data}
              members={group.data.members}
              myMemberId={me}
              onOpenForm={() => router.push({ pathname: '/groups/[groupId]/expense-form', params: { groupId } })}
            />
          ) : (
            // Archived group: read-only (SPEC "Conversation").
            <View style={[styles.archivedBar, { paddingBottom: insets.bottom + theme.space(3) }]} accessibilityRole="text">
              <Text style={styles.archivedText}>{t`Grupa zarchiwizowana`}</Text>
            </View>
          )}
        </KeyboardAvoidingView>
      )}
    </View>
  );
}

function Conversation({
  group,
  entries,
  claims,
  me,
  focusEntryId,
}: {
  group: GroupDetail;
  entries: ReceivedEntry[];
  claims: Claim[];
  me: string | null;
  focusEntryId: string | undefined;
}) {
  const { t } = useLingui();
  const { items, stickyHeaderIndices } = useMemo(
    () => conversationItems(entries, { members: group.members, myMemberId: me, baseCurrency: group.baseCurrency, claims }),
    [entries, group.members, me, group.baseCurrency, claims],
  );
  const listRef = useRef<FlashListRef<ConversationItem<Claim>>>(null);
  const newHighlightId = useNewEntryHighlight(items, listRef);
  const focusedId = useFocusedEntry(items, listRef, focusEntryId);
  const pinToBottom = usePinToBottomOnShrink(listRef);
  const highlightId = focusedId ?? newHighlightId;
  // Day strip (#38): opened from a sticky day separator, jumps to a day's separator by index.
  const [stripDay, setStripDay] = useState<LocalDate | null>(null);
  const stripDays = useMemo(
    () => dayStripDays(items, { startDate: group.startDate, endDate: group.endDate }),
    [items, group.startDate, group.endDate],
  );
  const jumpToDay = (index: number) => void listRef.current?.scrollToIndex({ index, animated: true, viewPosition: 0 });

  const known = useMemo(() => knownEntries(entries), [entries]);
  const actions = useEntryActionHandler(group, known);
  const conflicts = useEntryConflicts(group.id);
  const outbox = useOutboxState(group.id);
  // Receipt thumbnails and payer avatars (#26); without them bubbles show initials only.
  const receipts = useQuery(receiptsQuery(group.id)).data;
  const avatars = useQuery(groupAvatarsQuery(group.id)).data;

  const openEntry = (entryId: string) =>
    router.push({ pathname: '/groups/[groupId]/entries/[entryId]', params: { groupId: group.id, entryId } });
  const openConflict = (entryId: string) =>
    router.push({ pathname: '/groups/[groupId]/entry-conflict', params: { groupId: group.id, entryId } });
  const openUnsent = (entryId: string) =>
    router.push({ pathname: '/groups/[groupId]/unsent-entry', params: { groupId: group.id, entryId } });

  return (
    <View style={styles.container}>
      {items.length === 0 ? (
        <View style={styles.center}>
          <Text style={styles.emptyTitle}>{t`Brak wpisów`}</Text>
          <Text style={styles.muted}>{t`Wpisz kwotę i tytuł poniżej, żeby dodać pierwszy wydatek.`}</Text>
        </View>
      ) : (
        <FlashList
          ref={listRef}
          data={items}
          keyExtractor={(item) => item.key}
          getItemType={(item) => (item.type === 'entry' && item.entry.kind === 'settlement' ? 'settlement' : item.type)}
          stickyHeaderIndices={stickyHeaderIndices}
          extraData={[highlightId, conflicts, outbox, receipts, avatars]}
          // Opens at the newest entry; keeps following new ones while the user is near the bottom.
          maintainVisibleContentPosition={{ startRenderingFromBottom: true, autoscrollToBottomThreshold: 0.2 }}
          initialScrollIndex={items.length - 1}
          onScroll={pinToBottom.onScroll}
          scrollEventThrottle={16}
          onLayout={pinToBottom.onLayout}
          keyboardDismissMode="interactive"
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.list}
          renderItem={({ item }) =>
            item.type === 'day' ? (
              <DaySeparator item={item} baseCurrency={group.baseCurrency} onPress={() => setStripDay(item.date)} />
            ) : item.type === 'claim' ? (
              <ClaimMessage group={group} claim={item.claim} />
            ) : item.type === 'unsupported' ? (
              <UnsupportedEntryMessage />
            ) : item.entry.kind === 'settlement' ? (
              // Settlements are system messages, not bubbles (ADR-0017).
              <SettlementSystemMessage
                entry={item.entry}
                members={group.members}
                myMemberId={me}
                expense={linkedExpenseOf(item.entry, known)}
                highlighted={item.entry.id === highlightId}
                onPress={() => openEntry(item.entry.id)}
                onLongPress={() => actions.openMenu(item.entry)}
                actions={actions.actionsFor(item.entry)}
                onAction={(action) => actions.run(item.entry, action)}
                conflict={conflicts.has(item.entry.id)}
                queued={outbox.get(item.entry.id)?.status === 'queued'}
                failed={outbox.get(item.entry.id)?.status === 'failed'}
                onConflictPress={() =>
                  conflicts.has(item.entry.id) ? openConflict(item.entry.id) : openUnsent(item.entry.id)
                }
              />
            ) : (
              <EntryBubble
                item={item}
                baseCurrency={group.baseCurrency}
                highlighted={item.entry.id === highlightId}
                onPress={() => openEntry(item.entry.id)}
                onLongPress={() => actions.openMenu(item.entry)}
                actions={actions.actionsFor(item.entry)}
                onAction={(action) => actions.run(item.entry, action)}
                conflict={conflicts.has(item.entry.id)}
                queued={outbox.get(item.entry.id)?.status === 'queued'}
                failed={outbox.get(item.entry.id)?.status === 'failed'}
                onConflictPress={() =>
                  conflicts.has(item.entry.id) ? openConflict(item.entry.id) : openUnsent(item.entry.id)
                }
                receiptUrl={receipts?.get(item.entry.id)?.url}
                payerAvatarUrl={avatars?.get(item.payerId)}
              />
            )
          }
        />
      )}
      <DayStrip days={stripDays} current={stripDay} onPick={jumpToDay} onClose={() => setStripDay(null)} />
      {actions.elements}
    </View>
  );
}

/**
 * The long-press menu of bubbles and settlement messages and what its actions
 * do: "Edytuj" opens the full form for the entry (the settle sheet for a
 * settlement), "Usuń" soft-deletes it and offers "Cofnij" in a
 * snackbar (which says when the deleted expense's linked settlements stay, ADR-0025),
 * "Kopiuj kwotę" copies the bare amount. `elements` (menu +
 * snackbar) go below the list. "Historia" opens the entry's change history (#20).
 * In an archived group only Historia and Kopiuj kwotę are offered (`entryActions`); offline, the same
 * for entries someone else added. Offline edits and deletions of my entries go through the outbox (#23).
 */
function useEntryActionHandler(group: GroupDetail, entries: readonly Entry[]) {
  const { t } = useLingui();
  const { locale } = useLocale();
  const [menuEntry, setMenuEntry] = useState<Entry | null>(null);
  const [undo, setUndo] = useState<Entry | null>(null);
  const deleteEntry = useDeleteEntry(group.id);
  const restoreEntry = useRestoreEntry(group.id);
  const hideUndo = useCallback(() => setUndo(null), []);
  const online = useIsOnline();
  const userId = authClient.useSession().data?.user.id;
  // Offline, others' entries are read-only (ADR-0005): no Edytuj / Usuń on them.
  // entryActions also drops Historia where the group has no change history (ADR-0021).
  const actionsFor = (entry: Entry) => entryActions(entry, group, { offline: !online, userId });

  const run = (entry: Entry, action: EntryAction) => {
    switch (action) {
      case 'edit':
        router.push({ pathname: editScreen(entry), params: { groupId: group.id, entryId: entry.id } });
        return;
      case 'delete':
        setUndo(null);
        deleteEntry.mutate(entry, {
          onSuccess: (deleted) => setUndo(deleted),
          onError: (error) => {
            // A version conflict marks the bubble with "!" instead.
            if (error instanceof OutboxBlockedError) Alert.alert(t`Najpierw rozwiąż konflikt tego wpisu (czerwony „!”).`);
            else if (!versionConflictEntry(error)) Alert.alert(t`Nie udało się usunąć wpisu. Spróbuj ponownie.`);
          },
        });
        return;
      case 'history':
        router.push({ pathname: '/groups/[groupId]/history', params: { groupId: group.id, entryId: entry.id } });
        return;
      case 'copyAmount':
        void Clipboard.setStringAsync(amountForClipboard(entry.amount, entry.currency, locale)).then(() =>
          AccessibilityInfo.announceForAccessibility(t`Skopiowano kwotę`),
        );
        return;
    }
  };

  const titleOf = (entry: Entry) => (entry.kind === 'settlement' ? t`Spłata` : entry.title);
  // Deleting an expense keeps the settlements that pay it back (ADR-0025).
  const hasLinkedSettlements = (deleted: Entry) =>
    deleted.kind === 'expense' && entries.some((e) => e.kind === 'settlement' && e.expenseId === deleted.id);
  const elements = (
    <>
      {undo ? (
        <UndoSnackbar
          message={
            hasLinkedSettlements(undo)
              ? t`Usunięto: ${titleOf(undo)}. Spłaty za ten wydatek zostają.`
              : t`Usunięto: ${titleOf(undo)}`
          }
          busy={restoreEntry.isPending}
          onHide={hideUndo}
          onUndo={() =>
            restoreEntry.mutate(undo, {
              onSuccess: hideUndo,
              onError: () => Alert.alert(t`Nie udało się przywrócić wpisu.`),
            })
          }
        />
      ) : null}
      <EntryActionsMenu
        title={menuEntry ? titleOf(menuEntry) : null}
        actions={menuEntry ? actionsFor(menuEntry) : []}
        onClose={() => setMenuEntry(null)}
        onSelect={(action) => menuEntry && run(menuEntry, action)}
      />
    </>
  );

  return { openMenu: setMenuEntry, run, actionsFor, elements };
}

/**
 * Scrolls to an entry that just appeared (e.g. a backdated one landing above
 * the viewport) and highlights it briefly. Returns the highlighted entry id.
 */
function useNewEntryHighlight(
  items: ConversationItem<Claim>[],
  listRef: React.RefObject<FlashListRef<ConversationItem<Claim>> | null>,
): string | null {
  const known = useRef<Set<string> | null>(null);
  const [highlightId, setHighlightId] = useState<string | null>(null);

  useEffect(() => {
    const added = newestAddedEntry(known.current, items);
    known.current = new Set(items.flatMap((i) => (i.type === 'entry' ? [i.entry.id] : [])));
    if (!added) return;
    void listRef.current?.scrollToIndex({ index: added.index, animated: true, viewPosition: 0.5 });
    setHighlightId(added.id);
    const timer = setTimeout(() => setHighlightId(null), HIGHLIGHT_MS);
    return () => clearTimeout(timer);
  }, [items, listRef]);

  return highlightId;
}

/** How close to the end (pt) still counts as "at the newest entry". */
const AT_BOTTOM_PX = 24;

/**
 * Keeps the newest entry in view when the list gets shorter while the user is at the
 * bottom: the keyboard opening pads the screen from below and a scroll view keeps its
 * top, which would leave the newest entries under the composer (#205). Runs on every
 * layout of the animated keyboard padding, so the list follows the keyboard up.
 */
function usePinToBottomOnShrink(listRef: React.RefObject<FlashListRef<ConversationItem<Claim>> | null>) {
  const metrics = useRef({ offset: 0, content: 0, height: 0 });

  const onScroll = useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, contentSize, layoutMeasurement } = e.nativeEvent;
    metrics.current = { offset: contentOffset.y, content: contentSize.height, height: layoutMeasurement.height };
  }, []);

  const onLayout = useCallback(
    (e: LayoutChangeEvent) => {
      const height = e.nativeEvent.layout.height;
      const m = metrics.current;
      const atBottom = m.content - m.offset - m.height <= AT_BOTTOM_PX;
      if (m.height > 0 && height < m.height && atBottom && m.content > height) {
        const offset = m.content - height;
        listRef.current?.scrollToOffset({ offset, animated: false });
        m.offset = offset;
      }
      m.height = height;
    },
    [listRef],
  );

  return { onScroll, onLayout };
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
    gap: theme.space(2),
    padding: theme.space(6),
  },
  list: {
    paddingVertical: theme.space(2),
  },
  title: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space(2),
    maxWidth: 240,
  },
  titleText: {
    flexShrink: 1,
    fontSize: theme.font.sizeMd,
    fontWeight: theme.font.weightBold,
    color: theme.colors.text,
  },
  headerButtons: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  more: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontSize: theme.font.sizeLg,
    fontWeight: theme.font.weightBold,
    color: theme.colors.text,
  },
  muted: {
    fontSize: theme.font.sizeSm,
    color: theme.colors.textMuted,
    textAlign: 'center',
  },
  link: {
    fontSize: theme.font.sizeMd,
    color: theme.colors.primary,
  },
  archivedBar: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
    paddingHorizontal: theme.space(4),
    paddingTop: theme.space(3),
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  archivedText: {
    fontSize: theme.font.sizeMd,
    fontWeight: theme.font.weightBold,
    color: theme.colors.textMuted,
  },
}));
