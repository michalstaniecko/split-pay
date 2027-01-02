import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StyleSheet } from 'react-native-unistyles';

const PADDING = 12;

/**
 * The bottom panel of the receipt split screen. On a small phone or with large
 * system text its content scrolls, while the buttons stay in reach.
 */
export function PanelFrame({ children, actions }: { children: ReactNode; actions: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.panel, { paddingBottom: insets.bottom + PADDING }]}>
      <ScrollView bounces={false} style={styles.scroll} contentContainerStyle={styles.content}>
        {children}
      </ScrollView>
      <View style={styles.actions}>{actions}</View>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  panel: {
    flexShrink: 1,
    gap: theme.space(3),
    paddingTop: PADDING,
    borderTopWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.background,
  },
  scroll: {
    flexGrow: 0,
  },
  content: {
    gap: theme.space(3),
    paddingHorizontal: theme.space(3),
  },
  actions: {
    paddingHorizontal: theme.space(3),
  },
}));
