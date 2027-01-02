import { useLingui } from '@lingui/react/macro';
import { type ReactNode, useEffect, useEffectEvent } from 'react';
import { BackHandler, Pressable, Text, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { FormScrollView } from '@/components/form-scroll-view';
import { RevealedAboveKeyboard } from '@/components/revealed-above-keyboard';

/**
 * A small panel at the bottom of a form sheet, over the dimmed form. Render it
 * last in the screen, beside the form's scroll view. It is a view of the sheet and not a `Modal`,
 * so that what it opens (action sheet, camera, another route) is presented by
 * the sheet itself: iOS drops a presentation from a modal that is closing.
 */
export function FormPanel({
  title,
  closeLabel,
  onClose,
  children,
}: {
  title: string;
  /** "Zamknij" when omitted. */
  closeLabel?: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const { t } = useLingui();
  const close = useEffectEvent(onClose);
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      close();
      return true;
    });
    return () => subscription.remove();
  }, []);

  return (
    <View style={styles.overlay} accessibilityViewIsModal onAccessibilityEscape={onClose}>
      <FormScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        <Pressable style={styles.closeArea} onPress={onClose} accessible={false} />
        <View style={styles.card}>
          <View style={styles.header}>
            <Text style={styles.title} accessibilityRole="header">
              {title}
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={onClose}
              hitSlop={8}
              style={({ pressed }) => [styles.close, pressed && styles.pressed]}>
              <Text style={styles.closeLabel}>{closeLabel ?? t`Zamknij`}</Text>
            </Pressable>
          </View>
          <RevealedAboveKeyboard>{children}</RevealedAboveKeyboard>
        </View>
      </FormScrollView>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  overlay: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    start: 0,
    end: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
  },
  scroll: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: theme.space(3),
    paddingBottom: theme.space(8),
  },
  closeArea: {
    flexGrow: 1,
    minHeight: theme.space(16),
  },
  card: {
    gap: theme.space(2),
    padding: theme.space(4),
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.surface,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.space(3),
  },
  title: {
    flexShrink: 1,
    fontSize: theme.font.sizeLg,
    fontWeight: theme.font.weightBold,
    color: theme.colors.text,
  },
  close: {
    minHeight: 44,
    justifyContent: 'center',
  },
  closeLabel: {
    fontSize: theme.font.sizeMd,
    fontWeight: theme.font.weightBold,
    color: theme.colors.primary,
  },
  pressed: {
    opacity: 0.6,
  },
}));
