import { useLingui } from '@lingui/react/macro';
import { View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { Button } from '@/components/button';

/** The two buttons under an amount editor. */
export function EditorActions({ onCancel, onSave, canSave }: { onCancel: () => void; onSave: () => void; canSave: boolean }) {
  const { t } = useLingui();
  return (
    <View style={styles.row}>
      <View style={styles.action}>
        <Button variant="secondary" label={t`Anuluj`} onPress={onCancel} />
      </View>
      <View style={styles.action}>
        <Button label={t`Gotowe`} onPress={onSave} disabled={!canSave} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  row: {
    flexDirection: 'row',
    gap: theme.space(2),
  },
  action: {
    flex: 1,
  },
}));
