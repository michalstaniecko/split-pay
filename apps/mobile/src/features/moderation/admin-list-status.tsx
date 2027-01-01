import { useLingui } from '@lingui/react/macro';
import { ActivityIndicator, Text, View } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';
import { Button } from '@/components/button';
import { adminStyles } from './admin-styles';

/** What a section of the admin panel shows instead of its list: loading, an error with a retry, or "nothing here". */
export function AdminListStatus({
  query,
  empty,
  emptyText,
  errorText,
}: {
  query: { isPending: boolean; isError: boolean; refetch: () => unknown };
  empty: boolean;
  emptyText: string;
  errorText: string;
}) {
  const { t } = useLingui();
  const { theme } = useUnistyles();
  if (query.isPending) return <ActivityIndicator color={theme.colors.primary} />;
  if (query.isError) {
    return (
      <View style={adminStyles.card}>
        <Text style={adminStyles.error}>{errorText}</Text>
        <Button variant="secondary" label={t`Spróbuj ponownie`} onPress={() => void query.refetch()} />
      </View>
    );
  }
  return empty ? <Text style={adminStyles.muted}>{emptyText}</Text> : null;
}
