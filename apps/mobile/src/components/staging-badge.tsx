import { useLingui } from '@lingui/react/macro';
import { Text, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

const HEIGHT = 16;
/** How far the badge reaches into the status bar, to sit between the camera cut-out and the screen's title. */
const STATUS_BAR_OVERLAP = 6;

/**
 * Marks every screen of a build that talks to the staging API, so its data
 * isn't taken for production's. Touches pass through to what is below.
 */
export function StagingBadge() {
  const { t } = useLingui();
  return (
    <View style={styles.container}>
      <View style={styles.badge} accessible accessibilityLabel={t`Wersja testowa, API staging`}>
        <Text style={styles.label} allowFontScaling={false}>
          STAGING
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create((theme, rt) => ({
  container: {
    position: 'absolute',
    top: Math.max(rt.insets.top - STATUS_BAR_OVERLAP, 0),
    start: 0,
    end: 0,
    alignItems: 'center',
    pointerEvents: 'none',
  },
  badge: {
    height: HEIGHT,
    justifyContent: 'center',
    paddingHorizontal: theme.space(2),
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.text,
  },
  label: {
    fontSize: 10,
    lineHeight: 12,
    fontWeight: theme.font.weightBold,
    color: theme.colors.background,
  },
}));
