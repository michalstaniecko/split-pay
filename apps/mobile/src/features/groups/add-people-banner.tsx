import { useLingui } from '@lingui/react/macro';
import { Pressable, Text, View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { Icon } from '@/components/icon';

/**
 * The Conversation's nudge while I am the group's only member (#150,
 * `showsAddPeopleBanner`): tap → the "Dodaj osoby" step. Not dismissible.
 */
export function AddPeopleBanner({ onPress }: { onPress: () => void }) {
  const { t } = useLingui();
  const { theme } = useUnistyles();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint={t`Otwiera zapraszanie i dodawanie osób`}
      onPress={onPress}
      style={({ pressed }) => [styles.banner, pressed && styles.pressed]}>
      <View style={styles.row}>
        <Icon name="UserPlus" size={theme.font.sizeMd} color={theme.colors.primary} />
        <Text style={styles.text}>{t`W tej grupie jesteś tylko ty`}</Text>
        <Text style={styles.action}>{t`Dodaj osoby`}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create((theme) => ({
  banner: {
    paddingHorizontal: theme.space(4),
    paddingVertical: theme.space(2),
    minHeight: 44,
    justifyContent: 'center',
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: theme.space(2),
  },
  text: {
    flex: 1,
    fontSize: theme.font.sizeMd,
    color: theme.colors.text,
  },
  action: {
    fontSize: theme.font.sizeSm,
    fontWeight: theme.font.weightBold,
    color: theme.colors.primary,
  },
  pressed: {
    opacity: 0.6,
  },
}));
