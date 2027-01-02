import { useLingui } from '@lingui/react/macro';
import type { CurrencyCode, ReceiptBox } from '@split-pay/shared';
import { Image } from 'expo-image';
import { useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { useFormatters } from '@/i18n/use-formatters';
import { photoCacheKey } from '../photos/member-avatar';
import type { Size } from '../photos/photo-view';
import { MarkDots } from './mark-dots';
import type { MemberMark } from './member-marks';
import { stripOf } from './photo-geometry';
import { itemMemberIds, type ReceiptItem } from './receipt-split';
import { useItemLabel } from './use-item-label';

/** The items as rows, each with its strip of the photo: easier than the photo for a long receipt. */
export function ReceiptItemList({
  items,
  currency,
  marks,
  nameOf,
  photoUri,
  photoSize,
  onPressItem,
  onEditItem,
}: {
  items: readonly ReceiptItem[];
  currency: CurrencyCode;
  marks: ReadonlyMap<string, MemberMark>;
  nameOf: (memberId: string) => string;
  photoUri: string;
  photoSize: Size;
  onPressItem: (item: ReceiptItem) => void;
  onEditItem: (item: ReceiptItem) => void;
}) {
  const { t } = useLingui();
  const format = useFormatters();
  const labelOf = useItemLabel(currency, nameOf);
  return (
    <FlatList
      data={items}
      keyExtractor={(item) => item.id}
      style={styles.list}
      contentContainerStyle={styles.content}
      renderItem={({ item }) => (
        <View style={[styles.item, item.unsure && styles.unsure]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={labelOf(item)}
            onPress={() => onPressItem(item)}
            style={({ pressed }) => [styles.main, pressed && styles.pressed]}>
            {item.place && item.place.width > 0 ? (
              <PhotoStrip photoUri={photoUri} photoSize={photoSize} box={item.place} />
            ) : null}
            <View style={styles.row}>
              <View style={styles.texts}>
                <Text style={styles.name}>{item.name ?? t`Kwota na paragonie`}</Text>
                {item.discount < 0 ? (
                  <Text style={styles.hint}>{t`z rabatem ${format.amount(item.discount, currency)}`}</Text>
                ) : null}
              </View>
              <MarkDots marks={itemMemberIds(item).flatMap((id) => marks.get(id) ?? [])} />
              <Text style={styles.amount}>{format.amount(item.amount, currency)}</Text>
            </View>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t`Popraw: ${labelOf(item)}`}
            onPress={() => onEditItem(item)}
            style={({ pressed }) => [styles.edit, pressed && styles.pressed]}>
            <Text style={styles.editLabel}>{item.unsure ? t`Sprawdź` : t`Popraw`}</Text>
          </Pressable>
        </View>
      )}
    />
  );
}

function PhotoStrip({ photoUri, photoSize, box }: { photoUri: string; photoSize: Size; box: ReceiptBox }) {
  const [width, setWidth] = useState(0);
  const strip = stripOf(box, photoSize, width);
  return (
    <View
      style={[styles.strip, { height: strip.height }]}
      onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      {width > 0 ? (
        <Image
          source={{ uri: photoUri, cacheKey: photoCacheKey(photoUri) }}
          style={[styles.stripPhoto, strip.photo, { start: strip.x, top: strip.y }]}
          contentFit="fill"
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  list: {
    flex: 1,
  },
  content: {
    gap: theme.space(2),
    padding: theme.space(3),
  },
  item: {
    flexDirection: 'row',
    alignItems: 'stretch',
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
    overflow: 'hidden',
  },
  unsure: {
    borderColor: theme.colors.negative,
  },
  main: {
    flex: 1,
    gap: theme.space(2),
    padding: theme.space(2),
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space(2),
    minHeight: 32,
  },
  texts: {
    flex: 1,
  },
  name: {
    fontSize: theme.font.sizeMd,
    color: theme.colors.text,
  },
  hint: {
    fontSize: theme.font.sizeSm,
    color: theme.colors.textMuted,
  },
  amount: {
    fontSize: theme.font.sizeMd,
    fontWeight: theme.font.weightBold,
    color: theme.colors.text,
  },
  edit: {
    justifyContent: 'center',
    paddingHorizontal: theme.space(3),
    borderStartWidth: 1,
    borderColor: theme.colors.border,
  },
  editLabel: {
    fontSize: theme.font.sizeSm,
    fontWeight: theme.font.weightBold,
    color: theme.colors.primary,
  },
  // Places on a photo are physical: in a right-to-left layout `start` must stay the photo's left edge.
  strip: {
    direction: 'ltr',
    overflow: 'hidden',
    borderRadius: theme.radius.sm,
  },
  stripPhoto: {
    position: 'absolute',
  },
  pressed: {
    opacity: 0.6,
  },
}));
