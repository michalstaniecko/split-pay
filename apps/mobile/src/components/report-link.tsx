import { useLingui } from '@lingui/react/macro';
import { Pressable, Text } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { Icon } from '@/components/icon';

/**
 * "Zgłoś …" (#220, #243): small, muted and flagged, so reporting never looks
 * like one of the screen's actions. It goes last, below every button.
 */
export function ReportLink({ label, onPress }: { label: string; onPress: () => void }) {
  const { t } = useLingui();
  const { theme } = useUnistyles();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint={t`Wysyła zgłoszenie do administratorów`}
      onPress={onPress}
      style={({ pressed }) => [styles.link, pressed && styles.pressed]}>
      <Icon name="Flag" size={theme.font.sizeSm} color={theme.colors.textMuted} />
      <Text style={styles.label}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create((theme) => ({
  link: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.space(1.5),
    minHeight: 44,
    paddingHorizontal: theme.space(3),
  },
  label: {
    fontSize: theme.font.sizeSm,
    color: theme.colors.textMuted,
  },
  pressed: {
    opacity: 0.6,
  },
}));
