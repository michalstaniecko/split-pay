import { useLingui } from '@lingui/react/macro';
import { View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { Button } from '@/components/button';

/** The two buttons under an amount editor: a way out (or removing the item) and saving. */
export function EditorActions({
  onCancel,
  onRemove,
  onSave,
  canSave,
}: {
  onCancel: () => void;
  /** Shown instead of cancelling, for an item that can be removed. */
  onRemove?: (() => void) | undefined;
  onSave: () => void;
  canSave: boolean;
}) {
  const { t } = useLingui();
  return (
    <View style={styles.row}>
      <View style={styles.action}>
        {onRemove ? (
          <Button variant="destructive" label={t`Usuń`} onPress={onRemove} />
        ) : (
          <Button variant="secondary" label={t`Anuluj`} onPress={onCancel} />
        )}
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
