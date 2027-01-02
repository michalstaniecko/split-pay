import { useQuery } from '@tanstack/react-query';
import { ActivityIndicator, View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { PremiumScreen } from '@/features/premium/premium-screen';
import { meQuery } from '@/features/profile/me-query';
import { closeSheet } from '@/lib/close-sheet';

/** Tabwick Premium (ADR-0037), from Profile and from a premium feature someone has no access to. */
export default function PremiumSheet() {
  const { theme } = useUnistyles();
  const me = useQuery(meQuery()).data;
  if (!me?.premium) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={theme.colors.primary} />
      </View>
    );
  }
  return <PremiumScreen userId={me.id} status={me.premium} onClose={closeSheet} />;
}

const styles = StyleSheet.create((theme) => ({
  loading: {
    padding: theme.space(8),
    backgroundColor: theme.colors.background,
  },
}));
