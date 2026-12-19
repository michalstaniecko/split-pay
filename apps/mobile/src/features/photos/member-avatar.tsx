import { isRedacted } from '@split-pay/shared';
import { Image } from 'expo-image';
import { Text, View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { Icon } from '@/components/icon';

/**
 * A person's avatar: their photo when they set one (signed URL, cached by
 * URL path so refreshed signatures don't download it again), otherwise the
 * initial of their name, or a person glyph for a name an admin redacted
 * (ADR-0032). Decorative — the name is always shown next to it.
 */
export function MemberAvatar({
  name,
  url,
  size = 28,
  inverted = false,
  filled = false,
  initialSize,
}: {
  name: string;
  url?: string | null | undefined;
  size?: number;
  /** On a primary-coloured background (my own bubbles, header button). */
  inverted?: boolean;
  /** Initial in `onPrimary` on `primary` (others' bubble authors, Group info, Profile). */
  filled?: boolean;
  /** Font size of the initial; half the avatar size by default. */
  initialSize?: number;
}) {
  const { theme } = useUnistyles();
  const round = { width: size, height: size, borderRadius: size / 2 };
  const glyphSize = initialSize ?? Math.round(size * 0.5);
  if (url) {
    return (
      <Image
        source={{ uri: url, cacheKey: photoCacheKey(url) }}
        style={round}
        contentFit="cover"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      />
    );
  }
  return (
    <View style={[styles.initialBox, round, filled && styles.filledBox, inverted && styles.invertedBox]} importantForAccessibility="no-hide-descendants">
      {isRedacted(name.trim()) ? (
        <Icon name="User" size={glyphSize} color={filled ? theme.colors.onPrimary : inverted ? theme.colors.primary : theme.colors.text} />
      ) : (
        <Text style={[styles.initial, { fontSize: glyphSize }, filled && styles.filledText, inverted && styles.invertedText]}>
          {name.trim().charAt(0).toUpperCase() || '?'}
        </Text>
      )}
    </View>
  );
}

/** The object's path without the signature: stable for one photo across URL refreshes. */
export function photoCacheKey(url: string): string {
  return url.split('?')[0] ?? url;
}

const styles = StyleSheet.create((theme) => ({
  initialBox: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.border,
  },
  filledBox: {
    backgroundColor: theme.colors.primary,
  },
  filledText: {
    color: theme.colors.onPrimary,
  },
  invertedBox: {
    backgroundColor: theme.colors.onPrimary,
  },
  initial: {
    fontWeight: theme.font.weightBold,
    color: theme.colors.text,
  },
  invertedText: {
    color: theme.colors.primary,
  },
}));
