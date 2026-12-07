import { Image } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { appName } from '@/lib/app-name';

// The horizontal lockup (symbol + wordmark) from brand/final/export/logo/png; @2x/@3x resolve by density.
const colour = require('@/assets/images/logo-colour.png');
const reversed = require('@/assets/images/logo-reversed.png');

/**
 * The Tabwick logo: symbol and name. Brand colours are not themed (brand/final/guidelines.md):
 * the colour lockup on light themes, the reversed one (white, lime dot) on dark themes.
 */
export function AppLogo() {
  const { theme } = useUnistyles();
  return (
    <Image
      source={theme.scheme === 'dark' ? reversed : colour}
      style={styles.logo}
      // `alt` makes the image accessible on iOS too; a bare accessibilityLabel is skipped by VoiceOver.
      alt={appName}
      accessibilityRole="image"
    />
  );
}

const styles = StyleSheet.create({
  // 1x PNG size (239 x 40); 40 px tall is above the lockup's 20 px minimum.
  logo: {
    width: 239,
    height: 40,
    alignSelf: 'flex-start',
  },
});
