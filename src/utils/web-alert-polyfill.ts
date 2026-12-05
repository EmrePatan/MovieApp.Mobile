import { Alert, Platform, type AlertButton, type AlertOptions } from 'react-native';

export type BrowserDialogs = {
  alert: (message: string) => void;
  confirm: (message: string) => boolean;
};

/** One `Alert.alert` call waiting for, or shown by, the in-app `WebAlertHost`. */
export type WebAlertRequest = {
  id: number;
  title: string;
  message?: string;
  /** Never empty: a call without buttons gets a single default (OK) button. */
  buttons: AlertButton[];
  options?: AlertOptions;
};

/**
 * Shows an `Alert.alert` call with the browser's own dialogs. Only the fallback for when no
 * `WebAlertHost` is mounted (e.g. an alert raised before the root layout's first commit).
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
 * The button a dismissal (Esc, backdrop click) stands for: the cancel button, else the only
 * button of a notice (dismissing an acknowledgement acknowledges it). Undefined for a menu
 * without a cancel button, where dismissing runs no button and only `options.onDismiss`.
 */
export function getWebAlertDismissButton(buttons: AlertButton[]): AlertButton | undefined {
  const cancel = buttons.find((button) => button.style === 'cancel');
  if (cancel) {
    return cancel;
  }
  return buttons.length === 1 ? buttons[0] : undefined;
}

// --- Queue shared by Alert.alert and WebAlertHost -------------------------------------------

let nextId = 1;
let queue: WebAlertRequest[] = [];
let mountedHosts = 0;
const listeners = new Set<() => void>();

function emit(): void {
  for (const listener of listeners) {
    listener();
  }
}

export const webAlertQueue = {
  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },

  /** The alert on screen: the oldest one not yet answered. Alerts show one at a time, in order. */
  current(): WebAlertRequest | null {
    return queue[0] ?? null;
  },

  /** Called by `WebAlertHost` on mount; returns its unmount. While none is mounted, alerts fall back to browser dialogs. */
  registerHost(): () => void {
    mountedHosts += 1;
    emit();
    let registered = true;
    return () => {
      if (registered) {
        registered = false;
        mountedHosts = Math.max(0, mountedHosts - 1);
      }
    };
  },

  hasHost(): boolean {
    return mountedHosts > 0;
  },

  enqueue(
    title: string,
    message?: string,
    buttons?: AlertButton[],
    options?: AlertOptions,
  ): WebAlertRequest {
    const request: WebAlertRequest = {
      id: nextId++,
      title,
      message: message || undefined,
      buttons: buttons && buttons.length > 0 ? [...buttons] : [{}],
      options,
    };
    queue = [...queue, request];
    emit();
    return request;
  },

  /**
   * Answers alert `id` with `button` (or a dismissal when undefined). Ignored unless `id` is still
   * on screen, so a double click cannot run a handler twice. The alert leaves before its handler
   * runs, so a handler that raises another alert queues it behind nothing.
   */
  answer(id: number, button?: AlertButton): void {
    const shown = queue[0];
    if (!shown || shown.id !== id) {
      return;
    }
    queue = queue.slice(1);
    emit();
    if (button) {
      button.onPress?.();
    } else {
      shown.options?.onDismiss?.();
    }
  },

  /** Esc or a click outside: runs the dismiss button (see `getWebAlertDismissButton`). */
  dismiss(id: number): void {
    const shown = queue[0];
    if (!shown || shown.id !== id) {
      return;
    }
    webAlertQueue.answer(id, getWebAlertDismissButton(shown.buttons));
  },

  /** Test helper: forget every queued alert and host. */
  reset(): void {
    queue = [];
    mountedHosts = 0;
    emit();
  },
};

/**
 * React Native Web's `Alert.alert` does nothing, so every confirm, error and action sheet built on it
 * is silent on web. Call once at startup; native platforms are left untouched. On web the alerts are
 * drawn in the app by `WebAlertHost` (mounted in the root layout). Static rendering has no `window`
 * and is left alone too: no alert can be raised there.
 */
export function installWebAlertPolyfill(): void {
  if (Platform.OS !== 'web' || typeof window === 'undefined') {
    return;
  }

  Alert.alert = (title, message, buttons, options) => {
    if (webAlertQueue.hasHost()) {
      webAlertQueue.enqueue(title, message, buttons, options);
      return;
    }
    showAlertWithBrowserDialogs(window, title, message, buttons);
  };
}
