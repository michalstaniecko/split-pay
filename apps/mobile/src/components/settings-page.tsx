import type { ReactNode } from 'react';
import { StyleSheet } from 'react-native-unistyles';
import { FormScrollView } from '@/components/form-scroll-view';

/** Profile, Settings and their subpages (#243): a scrolling column of groups and sections. */
export function SettingsPage({ children }: { children: ReactNode }) {
  return <FormScrollView contentContainerStyle={styles.page}>{children}</FormScrollView>;
}

const styles = StyleSheet.create((theme) => ({
  page: {
    flexGrow: 1,
    gap: theme.space(5),
    padding: theme.space(4),
    paddingBottom: theme.space(14),
  },
}));
