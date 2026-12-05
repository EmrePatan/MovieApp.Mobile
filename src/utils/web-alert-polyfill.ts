import { Alert, Platform, type AlertButton } from 'react-native';

export type BrowserDialogs = {
  alert: (message: string) => void;
  confirm: (message: string) => boolean;
};

/**
 * Shows an `Alert.alert` call with the browser's own dialogs.
 * - No action button: a plain alert, then the cancel button's handler if any.
 * - One action: alert (no cancel button) or OK/Cancel confirm.
 * - Several actions (an action sheet): one confirm per action, in order; the first OK wins.
 */
export function showAlertWithBrowserDialogs(
  dialogs: BrowserDialogs,
  title: string,
  message?: string,
  buttons?: AlertButton[],
): void {
  const text = message ? `${title}\n\n${message}` : title;
  const list = buttons ?? [];
  const cancel = list.find((button) => button.style === 'cancel');
  const actions = list.filter((button) => button.style !== 'cancel');

  if (actions.length === 0) {
    dialogs.alert(text);
    cancel?.onPress?.();
    return;
  }

  if (actions.length === 1) {
    const action = actions[0]!;
    if (!cancel) {
      dialogs.alert(text);
      action.onPress?.();
      return;
    }

    if (dialogs.confirm(text)) {
      action.onPress?.();
    } else {
      cancel.onPress?.();
    }
    return;
  }

  for (const action of actions) {
    if (dialogs.confirm(`${text}\n\n${action.text ?? ''}`)) {
      action.onPress?.();
      return;
    }
  }
  cancel?.onPress?.();
}

/**
 * React Native Web's `Alert.alert` does nothing, so every confirm, error and action sheet built on it
 * is silent on web. Call once at startup; native platforms are left untouched.
 */
export function installWebAlertPolyfill(): void {
  if (Platform.OS !== 'web' || typeof window === 'undefined') {
    return;
  }

  Alert.alert = (title, message, buttons) => {
    showAlertWithBrowserDialogs(window, title, message, buttons);
  };
}
