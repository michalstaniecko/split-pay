import { Text, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import type { MemberMark } from './member-marks';

/** The members of an item as coloured dots with initials. Decorative: the item's label names them. */
export function MarkDots({ marks, size = 20 }: { marks: readonly MemberMark[]; size?: number }) {
  return (
    <View style={styles.row} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {marks.map((mark, index) => (
        <View
          key={index}
          style={[styles.dot, { width: size, height: size, borderRadius: size / 2, backgroundColor: mark.color }]}>
          {/* The dot has a fixed size, so its letters don't follow the system text size. */}
          <Text allowFontScaling={false} style={[styles.initials, { fontSize: size * 0.5 }]}>
            {mark.initials}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create(() => ({
  row: {
    flexDirection: 'row',
    gap: 2,
  },
  dot: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  initials: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
}));
