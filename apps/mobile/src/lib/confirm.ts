import { Alert } from 'react-native';

export interface ConfirmOptions {
  title: string;
  message?: string;
  confirmLabel: string;
  cancelLabel: string;
  /** `false` for a plain question, e.g. a consent; the confirm button is red otherwise. */
  destructive?: boolean;
}

/**
 * Asks before an action, by default a destructive one; resolves `true` when confirmed. Native:
 * an alert. The web build uses `window.confirm`
 * (`confirm.web.ts`) — `Alert.alert` does nothing on react-native-web.
 */
export function confirmAction({ title, message, confirmLabel, cancelLabel, destructive = true }: ConfirmOptions): Promise<boolean> {
  return new Promise((resolve) => {
    Alert.alert(
      title,
      message,
      [
        { text: cancelLabel, style: 'cancel', onPress: () => resolve(false) },
        { text: confirmLabel, style: destructive ? 'destructive' : 'default', onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    );
  });
}
