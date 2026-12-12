import { Alert } from 'react-native';

export interface ConfirmOptions {
  title: string;
  message?: string;
  confirmLabel: string;
  cancelLabel: string;
}

/**
 * Asks before a destructive action; resolves `true` when confirmed. Native:
 * an alert with a destructive button. The web build uses `window.confirm`
 * (`confirm.web.ts`) — `Alert.alert` does nothing on react-native-web.
 */
export function confirmAction({ title, message, confirmLabel, cancelLabel }: ConfirmOptions): Promise<boolean> {
  return new Promise((resolve) => {
    Alert.alert(
      title,
      message,
      [
        { text: cancelLabel, style: 'cancel', onPress: () => resolve(false) },
        { text: confirmLabel, style: 'destructive', onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    );
  });
}
