import type { ConfirmOptions } from './confirm';

export type { ConfirmOptions } from './confirm';

/** The browser's own confirmation dialog (`Alert.alert` is a no-op on react-native-web). */
export function confirmAction({ title, message }: ConfirmOptions): Promise<boolean> {
  return Promise.resolve(window.confirm(message ? `${title}\n\n${message}` : title));
}
