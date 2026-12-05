import { Alert } from 'react-native';

/**
 * Confirm / notice dialogs for the shared-list screens.
 * On web, `installWebAlertPolyfill` (app/_layout.tsx) shows these with the browser's own dialogs.
 */
export function confirmSharedWatchlistAction(options: {
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
}): void {
  Alert.alert(options.title, options.message, [
    { text: options.cancelLabel, style: 'cancel' },
    { text: options.confirmLabel, style: 'destructive', onPress: options.onConfirm },
  ]);
}

export function showSharedWatchlistNotice(message: string): void {
  Alert.alert(message);
}
