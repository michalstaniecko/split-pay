import { useLingui } from '@lingui/react/macro';
import type { ReceiptBox } from '@split-pay/shared';
import { randomUUID } from 'expo-crypto';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { BackHandler, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StyleSheet } from 'react-native-unistyles';
import { useFeatureFlags } from '@/features/flags/feature-flags';
import { useMayUseFeature } from '@/features/premium/use-may-use-feature';
import { useFormatters } from '@/i18n/use-formatters';
import { confirmAction } from '@/lib/confirm';
import { IconButton } from './icon-button';
import { editorFor, type ItemEditor } from './item-editor';
import { ItemEditorPanel } from './item-editor-panel';
import { memberMarks } from './member-marks';
import type { Size } from './photo-geometry';
import { PremiumReadingPanel } from './premium-reading-panel';
import { ReadingPanel } from './reading-panel';
import { ReceiptCanvas } from './receipt-canvas';
import { ReceiptItemList } from './receipt-item-list';
import { useReadingProblemMessage, useReceiptReading } from './receipt-reading';
import {
  type ReceiptItem,
  type ReceiptSplit,
  withItem,
  withoutItem,
  withReading,
  withToggledMember,
} from './receipt-split';
import type { ReceiptSplitSession } from './receipt-split-session';
import { SplitPanel } from './split-panel';
import { TotalEditorPanel } from './total-editor-panel';
import { historyOf, undone, withChange } from './undo-history';

/** Until the photo has loaded: a phone photo in portrait. */
const ASSUMED_PHOTO_SIZE: Size = { width: 3, height: 4 };

const loadedSize = ({ receipt }: ReceiptSplitSession): Size =>
  receipt.kind === 'local' || receipt.kind === 'uploaded' ? receipt.photo : ASSUMED_PHOTO_SIZE;

/**
 * Who pays for what, worked out on the receipt photo: amounts are put on it by
 * hand or read from it (ADR-0036), then given to members. "Gotowe" hands the
 * split back to the expense form; nothing is saved here.
 */
export function ReceiptSplitScreen({ session, onClose }: { session: ReceiptSplitSession; onClose: () => void }) {
  const { t } = useLingui();
  const format = useFormatters();
  const insets = useSafeAreaInsets();
  const { receiptReading } = useFeatureFlags();
  const mayRead = useMayUseFeature('receipt_reading');
  const { members, myMemberId, payerMemberId } = session;
  const [history, setHistory] = useState(() => historyOf(session.split));
  const [view, setView] = useState<'photo' | 'list'>('photo');
  const [photoSize, setPhotoSize] = useState(() => loadedSize(session));
  const [activeMemberId, setActiveMemberId] = useState(() => members.find((m) => m.id !== payerMemberId)?.id ?? members[0]!.id);
  const [lastItemId, setLastItemId] = useState<string | null>(null);
  const [editor, setEditor] = useState<ItemEditor | 'total' | null>(null);
  const readingProblemMessage = useReadingProblemMessage();

  const split = history.current;
  const change = (next: ReceiptSplit) => setHistory((current) => withChange(current, next));
  const reading = useReceiptReading(session, (result) =>
    setHistory((current) => withChange(current, withReading(current.current, result, randomUUID))),
  );

  const marks = memberMarks(members);
  const nameOf = (memberId: string) =>
    memberId === myMemberId ? t`Ty` : (members.find((m) => m.id === memberId)?.displayName ?? '?');
  const itemEditor = editor === 'total' ? null : editor;
  const canRead = receiptReading && split.items.length === 0;
  const unplaced = split.items.filter((item) => item.place === null).length;
  const showsList = view === 'list' && split.items.length > 0 && !itemEditor;

  const addAt = (place: ReceiptBox) => {
    if (reading.isPending || editor === 'total') return;
    if (editor) {
      if (editor.item.source === 'typed') setEditor({ ...editor, item: { ...editor.item, place } });
      return;
    }
    const item: ReceiptItem = {
      id: randomUUID(),
      source: 'typed',
      name: null,
      amount: 0,
      discount: 0,
      unsure: false,
      place,
      assignment: { kind: 'even', memberIds: [activeMemberId] },
    };
    setEditor(editorFor(item, { isNew: true }));
  };

  const pressItem = (item: ReceiptItem) => {
    if (editor) return;
    const opensEditor = item.source === 'typed' || item.unsure || item.assignment.kind === 'amounts';
    if (opensEditor) {
      setEditor(editorFor(item, { isNew: false }));
      return;
    }
    change(withItem(split, withToggledMember(item, activeMemberId)));
    setLastItemId(item.id);
  };

  const changed = history.past.length > 0;
  const close = async () => {
    const discard =
      !changed ||
      (await confirmAction({
        title: t`Odrzucić kwoty z paragonu?`,
        message: t`Zmiany na tym ekranie nie trafią do wydatku.`,
        confirmLabel: t`Odrzuć`,
        cancelLabel: t`Wróć do kwot`,
      }));
    if (discard) onClose();
  };
  const finish = () => {
    if (changed) session.onDone(split);
    onClose();
  };

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (editor) setEditor(null);
      else void close();
      return true;
    });
    return () => subscription.remove();
  });

  const panel = () => {
    if (editor === 'total') {
      return (
        <TotalEditorPanel
          split={split}
          onSave={(total) => {
            if (total !== split.total) change({ ...split, total });
            setEditor(null);
          }}
          onCancel={() => setEditor(null)}
        />
      );
    }
    if (editor) {
      return (
        <ItemEditorPanel
          editor={editor}
          split={split}
          members={members}
          marks={marks}
          nameOf={nameOf}
          onChange={setEditor}
          onSave={(item) => {
            change(withItem(split, item));
            setLastItemId(item.id);
            setEditor(null);
          }}
          onRemove={() => {
            change(withoutItem(split, editor.item.id));
            setEditor(null);
          }}
          onCancel={() => setEditor(null)}
        />
      );
    }
    if (canRead && !mayRead) return <PremiumReadingPanel onOpenPremium={() => router.push('/premium')} />;
    if (canRead) {
      return (
        <ReadingPanel
          reading={reading.isPending}
          problem={reading.isError ? readingProblemMessage(reading.error) : null}
          onRead={() => reading.mutate(split.currency)}
        />
      );
    }
    return (
      <SplitPanel
        split={split}
        members={members}
        marks={marks}
        nameOf={nameOf}
        activeMemberId={activeMemberId}
        lastItem={split.items.find((item) => item.id === lastItemId)}
        payerMemberId={payerMemberId}
        paidByMe={payerMemberId === myMemberId}
        unplaced={showsList ? 0 : unplaced}
        onPickMember={setActiveMemberId}
        onEditItem={(item) => setEditor(editorFor(item, { isNew: false }))}
        onEditTotal={() => setEditor('total')}
        onChangeUnassigned={(unassigned) => {
          if (unassigned !== split.unassigned) change({ ...split, unassigned });
        }}
        onDone={finish}
      />
    );
  };

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <IconButton icon="X" label={t`Zamknij`} onPress={() => void close()} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t`Zmień sumę paragonu`}
          disabled={reading.isPending}
          onPress={() => setEditor('total')}
          style={styles.heading}>
          <Text style={styles.title} numberOfLines={1}>{t`Kwoty na paragonie`}</Text>
          <Text style={styles.total}>
            {split.total === null ? t`Wpisz sumę` : t`Suma: ${format.amount(split.total, split.currency)}`}
          </Text>
        </Pressable>
        <IconButton
          icon="Undo2"
          label={t`Cofnij`}
          disabled={!changed || editor !== null}
          onPress={() => setHistory(undone)}
        />
        {split.items.length > 0 ? (
          <IconButton
            icon={showsList ? 'Receipt' : 'List'}
            label={showsList ? t`Pokaż zdjęcie` : t`Pokaż listę`}
            onPress={() => setView(showsList ? 'photo' : 'list')}
          />
        ) : null}
      </View>
      <View style={styles.stage}>
        {showsList ? (
          <ReceiptItemList
            items={split.items}
            currency={split.currency}
            marks={marks}
            nameOf={nameOf}
            photoUri={session.photoUri}
            photoSize={photoSize}
            onPressItem={pressItem}
            onEditItem={(item) => setEditor(editorFor(item, { isNew: false }))}
          />
        ) : (
          <ReceiptCanvas
            photoUri={session.photoUri}
            photoSize={photoSize}
            onPhotoSize={setPhotoSize}
            items={split.items}
            currency={split.currency}
            marks={marks}
            nameOf={nameOf}
            focus={itemEditor?.item ?? null}
            onPressPhoto={addAt}
            onPressItem={pressItem}
          />
        )}
      </View>
      {panel()}
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  screen: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space(2),
    paddingHorizontal: theme.space(3),
    paddingVertical: theme.space(2),
  },
  heading: {
    flex: 1,
    minHeight: 44,
    justifyContent: 'center',
  },
  title: {
    fontSize: theme.font.sizeMd,
    fontWeight: theme.font.weightBold,
    color: theme.colors.text,
  },
  total: {
    fontSize: theme.font.sizeSm,
    fontWeight: theme.font.weightBold,
    color: theme.colors.primary,
  },
  stage: {
    flex: 1,
    minHeight: 120,
  },
}));
