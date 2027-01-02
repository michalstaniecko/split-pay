import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { Icon } from '@/components/icon';

/**
 * A row in a `ListGroup` (#243). A `link` opens a subpage: its label, an
 * optional hint under it, the current value and a chevron at the end. An
 * `action` does something right away: a centred label, red when it loses
 * something (sign out).
 */
export type ListRowProps =
  | {
      kind: 'link';
      label: string;
      /** The current setting, e.g. "Polski"; muted, before the chevron. */
      value?: string;
      /** A muted line under the label, e.g. the account's email. */
      hint?: string;
      /** The hint says what is wrong with the setting: red instead of muted. */
      hintIsProblem?: boolean;
      /** Before the label, e.g. the account's avatar; decorative, so screen readers skip it. */
      leading?: ReactNode;
      /** Before the chevron, e.g. a photo's thumbnail; decorative like `leading`. */
      trailing?: ReactNode;
      /** Replaces the texts for screen readers when they don't say it all, e.g. with a `trailing` picture. */
      accessibilityLabel?: string;
      onPress: () => void;
    }
  | {
      kind: 'action';
      label: string;
      tone: 'default' | 'destructive';
      loading?: boolean;
      onPress: () => void;
    };

export function ListRow(props: ListRowProps) {
  return props.kind === 'link' ? <LinkRow {...props} /> : <ActionRow {...props} />;
}

function LinkRow({
  label,
  value,
  hint,
  hintIsProblem = false,
  leading,
  trailing,
  accessibilityLabel,
  onPress,
}: Extract<ListRowProps, { kind: 'link' }>) {
  const { theme } = useUnistyles();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      {leading ? <Decorative>{leading}</Decorative> : null}
      <View style={styles.text}>
        <Text style={styles.label}>{label}</Text>
        {hint ? <Text style={[styles.hint, hintIsProblem && styles.problem]}>{hint}</Text> : null}
      </View>
      {value ? (
        <Text style={styles.value} numberOfLines={1}>
          {value}
        </Text>
      ) : null}
      {trailing ? <Decorative>{trailing}</Decorative> : null}
      <Icon name="ChevronRight" color={theme.colors.textMuted} />
    </Pressable>
  );
}

function Decorative({ children }: { children: ReactNode }) {
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {children}
    </View>
  );
}

function ActionRow({ label, tone, loading = false, onPress }: Extract<ListRowProps, { kind: 'action' }>) {
  const { theme } = useUnistyles();
  const color = tone === 'destructive' ? theme.colors.negative : theme.colors.primary;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: loading, busy: loading }}
      disabled={loading}
      onPress={onPress}
      style={({ pressed }) => [styles.row, styles.action, (pressed || loading) && styles.pressed]}>
      {loading ? (
        <ActivityIndicator color={color} />
      ) : (
        <Text style={[styles.actionLabel, tone === 'destructive' ? styles.destructive : styles.default]}>{label}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create((theme) => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space(3),
    minHeight: 50,
    paddingHorizontal: theme.space(4),
    paddingVertical: theme.space(2),
  },
  pressed: {
    opacity: 0.6,
  },
  text: {
    flex: 1,
    gap: theme.space(0.5),
  },
  label: {
    fontSize: theme.font.sizeMd,
    color: theme.colors.text,
  },
  hint: {
    fontSize: theme.font.sizeSm,
    color: theme.colors.textMuted,
  },
  problem: {
    color: theme.colors.negative,
  },
  value: {
    flexShrink: 1,
    fontSize: theme.font.sizeMd,
    color: theme.colors.textMuted,
  },
  action: {
    justifyContent: 'center',
  },
  actionLabel: {
    fontSize: theme.font.sizeMd,
    fontWeight: theme.font.weightBold,
    textAlign: 'center',
  },
  default: {
    color: theme.colors.primary,
  },
  destructive: {
    color: theme.colors.negative,
  },
}));
