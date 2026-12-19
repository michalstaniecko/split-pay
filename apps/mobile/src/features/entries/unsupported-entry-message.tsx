import { Text, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { unsupportedEntryText } from './unsupported-entry-text';

/**
 * An unsupported entry in the Conversation (ADR-0033): a centred note in its
 * place, with no detail and no actions, since this build can't read it.
 */
export function UnsupportedEntryMessage() {
  return (
    <View style={styles.row}>
      <Text style={styles.message} accessibilityRole="text">
        {unsupportedEntryText()}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  row: {
    alignItems: 'center',
    marginVertical: theme.space(1),
  },
  message: {
    maxWidth: '90%',
    paddingHorizontal: theme.space(3),
    paddingVertical: theme.space(1.5),
    borderRadius: theme.radius.pill,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
    fontSize: theme.font.sizeSm,
    fontStyle: 'italic',
    color: theme.colors.textMuted,
    textAlign: 'center',
  },
}));
