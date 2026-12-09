import { useMemo } from 'react';
import { View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { qrModules } from './group-link';

const QR_SIZE = 200;

/**
 * A QR code drawn with Views (no native SVG module needed): one rectangle per
 * run of dark modules in a row. Always dark-on-light with a quiet zone, whatever
 * the theme, so cameras can read it.
 */
export function QrCode({ value, label }: { value: string; label: string }) {
  const { runs, size } = useMemo(() => {
    const modules = qrModules(value);
    const found: { row: number; col: number; length: number }[] = [];
    modules.forEach((cells, row) => {
      let col = 0;
      while (col < cells.length) {
        if (!cells[col]) {
          col += 1;
          continue;
        }
        const start = col;
        while (cells[col]) col += 1;
        found.push({ row, col: start, length: col - start });
      }
    });
    return { runs: found, size: modules.length };
  }, [value]);
  const cell = QR_SIZE / size;

  return (
    <View style={styles.qrFrame} accessible accessibilityRole="image" accessibilityLabel={label}>
      <View style={[styles.qr, { width: QR_SIZE, height: QR_SIZE }]}>
        {runs.map(({ row, col, length }) => (
          <View
            key={`${row}:${col}`}
            style={[styles.qrModule, { top: row * cell, start: col * cell, width: length * cell, height: cell }]}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  qrFrame: {
    alignSelf: 'center',
    padding: theme.space(4),
    borderRadius: theme.radius.md,
    // Fixed colours on purpose: QR codes must stay dark on light in every theme.
    backgroundColor: '#FFFFFF',
  },
  qr: {
    position: 'relative',
    // RTL must not mirror the code.
    direction: 'ltr',
  },
  qrModule: {
    position: 'absolute',
    backgroundColor: '#000000',
  },
}));
