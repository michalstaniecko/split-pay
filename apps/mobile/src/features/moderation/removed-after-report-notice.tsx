import { useLingui } from '@lingui/react/macro';
import { Text } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

/** Says that an admin removed this content (a name, a title, a receipt, an avatar) after a report (#220, ADR-0032). */
export function RemovedAfterReportNotice({ content = 'text' }: { content?: 'text' | 'avatar' }) {
  const { t } = useLingui();
  const message = content === 'avatar' ? t`Zdjęcie profilowe usunięte po zgłoszeniu.` : t`Treść usunięta po zgłoszeniu.`;
  return <Text style={styles.notice}>{message}</Text>;
}

const styles = StyleSheet.create((theme) => ({
  notice: {
    fontSize: theme.font.sizeSm,
    color: theme.colors.textMuted,
  },
}));
