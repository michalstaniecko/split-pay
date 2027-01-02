import { useLingui } from '@lingui/react/macro';
import type { CurrencyCode, ReceiptBox } from '@split-pay/shared';
import { Pressable, Text, View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { useFormatters } from '@/i18n/use-formatters';
import type { Size } from '../photos/photo-view';
import { ZoomablePhoto } from '../photos/zoomable-photo';
import { IconButton } from './icon-button';
import { MarkDots } from './mark-dots';
import type { MemberMark } from './member-marks';
import { pointAt } from './photo-geometry';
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
  const focusPlace = focus?.place ?? null;
  const placed = items.filter((item) => item.place !== null && item.id !== focus?.id);
  return (
    <ZoomablePhoto
      uri={photoUri}
      photoSize={photoSize}
      onPhotoSize={onPhotoSize}
      fit="width"
      accessibilityLabel={t`Zdjęcie paragonu`}
      focus={focusPlace && middleOf(focusPlace)}
      press={{
        accessibilityLabel: t`Dodaj kwotę w tym miejscu zdjęcia`,
        onPress: (at, shown) => onPressPhoto(pointAt(at, shown)),
      }}
      overlay={(shown) =>
        [...placed, ...(focus ? [focus] : [])].map((item) => (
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
        ))
      }
      controls={({ zoomIn, zoomOut }) => (
        <View style={styles.zoom}>
          <IconButton icon="Plus" label={t`Powiększ`} disabled={!zoomIn} onPress={() => zoomIn?.()} />
          <IconButton icon="Minus" label={t`Pomniejsz`} disabled={!zoomOut} onPress={() => zoomOut?.()} />
        </View>
      )}
    />
  );
}

const middleOf = (place: ReceiptBox) => ({ x: place.x + place.width / 2, y: place.y + place.height / 2 });

const percent = (fraction: number) => `${fraction * 100}%` as const;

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
          { top: percent(place.y) },
          labelBefore ? { end: percent(1 - place.x) } : { start: percent(place.x) },
          highlighted && styles.pinHighlighted,
        ]}>
        <MarkDots marks={itemMarks} size={18} />
        <Text style={styles.pinAmount}>{format.amount(item.amount, currency)}</Text>
      </Pressable>
    );
  }
  const color = item.unsure ? theme.colors.negative : (itemMarks[0]?.color ?? theme.colors.primary);
  return (
    <Pressable
      {...common}
      style={[
        styles.line,
        {
          top: percent(place.y),
          start: percent(place.x),
          width: percent(place.width),
          height: percent(place.height),
          borderColor: color,
          borderWidth: highlighted || item.unsure ? 2 : 1,
          backgroundColor: withOpacity(color, itemMarks.length > 0 ? 0.25 : 0.06),
        },
      ]}>
      <MarkDots marks={itemMarks} size={Math.max(12, Math.min(20, place.height * photo.height))} />
    </Pressable>
  );
}

/** `#RRGGBB` with an alpha channel. */
const withOpacity = (color: string, opacity: number) =>
  `${color}${Math.round(opacity * 255).toString(16).padStart(2, '0')}`;

const styles = StyleSheet.create((theme) => ({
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
    marginTop: -PIN_HEIGHT / 2,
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
