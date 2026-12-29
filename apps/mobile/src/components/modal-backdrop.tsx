import { useLingui } from '@lingui/react/macro';
import type { ReactNode } from 'react';
import { Pressable, type StyleProp, View, type ViewStyle } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

/**
 * The dimmed area of a `Modal`: a press outside `children` closes it.
 * The pressable lies behind the content, not around it, because iOS exposes
 * a pressable and everything inside it as one element, which would hide the
 * content from VoiceOver.
 */
export function ModalBackdrop({
  onClose,
  style,
  children,
}: {
  onClose: () => void;
  /** Places the content: padding and `justifyContent`. */
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const { t } = useLingui();
  return (
    <View style={[styles.backdrop, style]}>
      <Pressable style={styles.closeArea} onPress={onClose} accessibilityRole="button" accessibilityLabel={t`Zamknij`} />
      {children}
    </View>
  );
}

const styles = StyleSheet.create(() => ({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
  },
  closeArea: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    start: 0,
    end: 0,
  },
}));
