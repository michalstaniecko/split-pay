import { useLingui } from '@lingui/react/macro';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

/**
 * The bar that stays at the top of a form sheet, so that saving and leaving
 * never need a scroll. Render it as the sticky first child of the sheet's
 * `FormScrollView`, and that scroll view as the screen's own root (or the first
 * child of its root fragment): on iOS, react-native-screens stretches the
 * sheet's scroll view over the whole sheet, covering a bar above it, and leaves
 * the sheet blank when the scroll view is nested in another view.
 */
export function FormSheetHeader({
  title,
  onCancel,
  onSave,
  saving,
  saveDisabled = false,
}: {
  title: string;
  onCancel: () => void;
  onSave: () => void;
  saving: boolean;
  saveDisabled?: boolean;
}) {
  const { t } = useLingui();
  const { theme } = useUnistyles();
  const inactive = saving || saveDisabled;
  return (
    <View style={styles.header}>
      <View style={styles.side}>
        <Pressable
          accessibilityRole="button"
          onPress={onCancel}
          hitSlop={8}
          style={({ pressed }) => [styles.cancel, pressed && styles.dimmed]}>
          <Text style={styles.cancelLabel}>{t`Anuluj`}</Text>
        </Pressable>
      </View>
      <Text style={styles.title} accessibilityRole="header" numberOfLines={1}>
        {title}
      </Text>
      <View style={[styles.side, styles.end]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t`Zapisz`}
          accessibilityState={{ disabled: inactive, busy: saving }}
          disabled={inactive}
          onPress={onSave}
          hitSlop={4}
          style={({ pressed }) => [styles.save, (pressed || inactive) && styles.dimmed]}>
          {saving ? (
            <ActivityIndicator color={theme.colors.onPrimary} />
          ) : (
            <Text style={styles.saveLabel}>{t`Zapisz`}</Text>
          )}
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space(2),
    paddingHorizontal: theme.space(4),
    paddingTop: theme.space(5),
    paddingBottom: theme.space(2),
    backgroundColor: theme.colors.background,
  },
  side: {
    flex: 1,
    alignItems: 'flex-start',
  },
  end: {
    alignItems: 'flex-end',
  },
  title: {
    flexShrink: 1,
    fontSize: theme.font.sizeMd,
    fontWeight: theme.font.weightBold,
    color: theme.colors.text,
  },
  cancel: {
    minHeight: 40,
    justifyContent: 'center',
  },
  cancelLabel: {
    fontSize: theme.font.sizeMd,
    color: theme.colors.primary,
  },
  save: {
    minWidth: 88,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.space(4),
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.primary,
  },
  saveLabel: {
    fontSize: theme.font.sizeMd,
    fontWeight: theme.font.weightBold,
    color: theme.colors.onPrimary,
  },
  dimmed: {
    opacity: 0.6,
  },
}));
