import { useLingui } from '@lingui/react/macro';
import type { CurrencyCode, ReceiptBox } from '@split-pay/shared';
import { Image } from 'expo-image';
import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { useFormatters } from '@/i18n/use-formatters';
import { photoCacheKey } from '../photos/member-avatar';
import { IconButton } from './icon-button';
import { MarkDots } from './mark-dots';
import type { MemberMark } from './member-marks';
import {
  centredFraction,
  MAX_ZOOM,
  offsetCentring,
  photoSizeIn,
  pointAt,
  type Size,
  zoomedIn,
  zoomedOut,
} from './photo-geometry';
import { itemMemberIds, type ReceiptItem } from './receipt-split';
import { useItemLabel } from './use-item-label';

const PIN_HEIGHT = 28;
/** A pin's label goes to the other side of its point when there is no room for it before the point. */
const PIN_LABEL_ROOM = 0.35;

/**
 * The receipt photo with an amount on every item: read lines are framed,
 * typed amounts are labels next to the spot that was pressed. Pressing the
 * photo elsewhere adds an amount there.
 */
export function ReceiptCanvas({
  photoUri,
  photoSize,
  onPhotoSize,
  items,
  currency,
  marks,
  nameOf,
  focus,
  onPressPhoto,
  onPressItem,
}: {
  photoUri: string;
  /** Only its proportions matter. */
  photoSize: Size;
  onPhotoSize: (size: Size) => void;
  items: readonly ReceiptItem[];
  currency: CurrencyCode;
  marks: ReadonlyMap<string, MemberMark>;
  nameOf: (memberId: string) => string;
  /** The item being edited: highlighted and scrolled into view. */
  focus: ReceiptItem | null;
  onPressPhoto: (place: ReceiptBox) => void;
  onPressItem: (item: ReceiptItem) => void;
}) {
  const { t } = useLingui();
  const [viewport, setViewport] = useState<Size>({ width: 0, height: 0 });
  const [zoom, setZoom] = useState(1);
  const vertical = useRef<ComponentRef<typeof ScrollView>>(null);
  const horizontal = useRef<ComponentRef<typeof ScrollView>>(null);
  const offset = useRef({ x: 0, y: 0 });
  /** The middle of the view before a zoom, restored once the photo has its new size. */
  const centreToRestore = useRef<{ x: number; y: number } | null>(null);
  const shown = photoSizeIn(viewport.width, photoSize, zoom);

  const changeZoom = (next: number) => {
    centreToRestore.current = {
      x: centredFraction(offset.current.x, shown.width, viewport.width),
      y: centredFraction(offset.current.y, shown.height, viewport.height),
    };
    setZoom(next);
  };

  const focusPlace = focus?.place ?? null;
  const focusY = focusPlace === null ? null : focusPlace.y + focusPlace.height / 2;
  useEffect(() => {
    if (focusY === null || viewport.height === 0) return;
    vertical.current?.scrollTo({ y: offsetCentring(focusY, shown.height, viewport.height) });
  }, [focusY, shown.height, viewport.height]);

  const placed = items.filter((item) => item.place !== null && item.id !== focus?.id);
  return (
    <View style={styles.container}>
      <ScrollView
        ref={vertical}
        style={styles.container}
        scrollEventThrottle={16}
        onLayout={({ nativeEvent: { layout } }) => setViewport({ width: layout.width, height: layout.height })}
        onScroll={({ nativeEvent }) => {
          offset.current.y = nativeEvent.contentOffset.y;
        }}
        onContentSizeChange={(_width, height) => {
          const centre = centreToRestore.current;
          if (centre) vertical.current?.scrollTo({ y: offsetCentring(centre.y, height, viewport.height), animated: false });
        }}>
        <ScrollView
          ref={horizontal}
          horizontal
          showsHorizontalScrollIndicator={false}
          scrollEventThrottle={16}
          onScroll={({ nativeEvent }) => {
            offset.current.x = nativeEvent.contentOffset.x;
          }}
          onContentSizeChange={(width) => {
            const centre = centreToRestore.current;
            if (centre) horizontal.current?.scrollTo({ x: offsetCentring(centre.x, width, viewport.width), animated: false });
          }}>
          <View style={[styles.canvas, shown]}>
            <Image
              source={{ uri: photoUri, cacheKey: photoCacheKey(photoUri) }}
              style={shown}
              contentFit="fill"
              onLoad={({ source }) => onPhotoSize({ width: source.width, height: source.height })}
              accessibilityLabel={t`Zdjęcie paragonu`}
            />
            <Pressable
              style={styles.cover}
              accessibilityRole="button"
              accessibilityLabel={t`Dodaj kwotę w tym miejscu zdjęcia`}
              onPress={({ nativeEvent }) => onPressPhoto(pointAt({ x: nativeEvent.locationX, y: nativeEvent.locationY }, shown))}
            />
            {[...placed, ...(focus ? [focus] : [])].map((item) => (
              <PlacedItem
                key={item.id}
                item={item}
                photo={shown}
                currency={currency}
                marks={marks}
                nameOf={nameOf}
                highlighted={item.id === focus?.id}
                onPress={() => onPressItem(item)}
              />
            ))}
          </View>
        </ScrollView>
      </ScrollView>
      <View style={styles.zoom}>
        <IconButton icon="Plus" label={t`Powiększ`} disabled={zoom >= MAX_ZOOM} onPress={() => changeZoom(zoomedIn(zoom))} />
        <IconButton icon="Minus" label={t`Pomniejsz`} disabled={zoom <= 1} onPress={() => changeZoom(zoomedOut(zoom))} />
      </View>
    </View>
  );
}

function PlacedItem({
  item,
  photo,
  currency,
  marks,
  nameOf,
  highlighted,
  onPress,
}: {
  item: ReceiptItem;
  photo: Size;
  currency: CurrencyCode;
  marks: ReadonlyMap<string, MemberMark>;
  nameOf: (memberId: string) => string;
  highlighted: boolean;
  onPress: () => void;
}) {
  const { theme } = useUnistyles();
  const format = useFormatters();
  const labelOf = useItemLabel(currency, nameOf);
  const { place } = item;
  if (!place) return null;
  const itemMarks = itemMemberIds(item).flatMap((id) => marks.get(id) ?? []);
  const common = { accessibilityRole: 'button', accessibilityLabel: labelOf(item), hitSlop: 6, onPress } as const;

  if (item.source === 'typed') {
    const labelBefore = place.x > PIN_LABEL_ROOM;
    return (
      <Pressable
        {...common}
        style={[
          styles.pin,
          { top: place.y * photo.height - PIN_HEIGHT / 2 },
          labelBefore ? { end: (1 - place.x) * photo.width } : { start: place.x * photo.width },
          highlighted && styles.pinHighlighted,
        ]}>
        <MarkDots marks={itemMarks} size={18} />
        <Text style={styles.pinAmount}>{format.amount(item.amount, currency)}</Text>
      </Pressable>
    );
  }
  const color = item.unsure ? theme.colors.negative : (itemMarks[0]?.color ?? theme.colors.primary);
  const height = place.height * photo.height;
  return (
    <Pressable
      {...common}
      style={[
        styles.line,
        {
          top: place.y * photo.height,
          start: place.x * photo.width,
          width: place.width * photo.width,
          height,
          borderColor: color,
          borderWidth: highlighted || item.unsure ? 2 : 1,
          backgroundColor: withOpacity(color, itemMarks.length > 0 ? 0.25 : 0.06),
        },
      ]}>
      <MarkDots marks={itemMarks} size={Math.max(12, Math.min(20, height))} />
    </Pressable>
  );
}

/** `#RRGGBB` with an alpha channel. */
const withOpacity = (color: string, opacity: number) =>
  `${color}${Math.round(opacity * 255).toString(16).padStart(2, '0')}`;

const styles = StyleSheet.create((theme) => ({
  container: {
    flex: 1,
  },
  // Places on a photo are physical: in a right-to-left layout `start` must stay the photo's left edge.
  canvas: {
    direction: 'ltr',
  },
  cover: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    start: 0,
    end: 0,
  },
  zoom: {
    position: 'absolute',
    end: theme.space(3),
    bottom: theme.space(3),
    gap: theme.space(2),
  },
  // Labels lie on a photo, so they look the same in every theme.
  pin: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space(1),
    height: PIN_HEIGHT,
    paddingHorizontal: theme.space(2),
    borderRadius: theme.radius.pill,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    backgroundColor: '#1A1033',
  },
  pinHighlighted: {
    borderColor: theme.colors.accent,
  },
  pinAmount: {
    fontSize: theme.font.sizeSm,
    fontWeight: theme.font.weightBold,
    color: '#FFFFFF',
  },
  line: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 3,
  },
}));
