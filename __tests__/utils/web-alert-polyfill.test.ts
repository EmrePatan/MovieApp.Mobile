import { Alert, Platform } from 'react-native';
import {
  getWebAlertDismissButton,
  installWebAlertPolyfill,
  showAlertWithBrowserDialogs,
  webAlertQueue,
  type BrowserDialogs,
} from '@/utils/web-alert-polyfill';

// Hoisted above the imports by Jest.
jest.mock('react-native', () => ({
  Alert: { alert: jest.fn() },
  Platform: { OS: 'ios' },
}));

function fakeDialogs(confirmAnswers: boolean[] = []): BrowserDialogs & {
  alerts: string[];
  confirms: string[];
} {
  const alerts: string[] = [];
  const confirms: string[] = [];
  return {
    alerts,
    confirms,
    alert: (message) => {
      alerts.push(message);
    },
    confirm: (message) => {
      confirms.push(message);
      return confirmAnswers.shift() ?? false;
    },
  };
}

afterEach(() => {
  webAlertQueue.reset();
});

describe('showAlertWithBrowserDialogs (fallback before the host mounts)', () => {
  it('shows a plain notice with title and message', () => {
    const dialogs = fakeDialogs();
    showAlertWithBrowserDialogs(dialogs, 'Failed', 'Try again');
    expect(dialogs.alerts).toEqual(['Failed\n\nTry again']);
    expect(dialogs.confirms).toEqual([]);
  });

  it('runs the action of a cancel + destructive confirm only on OK', () => {
    const onDelete = jest.fn();
    const onCancel = jest.fn();
    const buttons = [
      { text: 'Cancel', style: 'cancel' as const, onPress: onCancel },
      { text: 'Delete', style: 'destructive' as const, onPress: onDelete },
    ];

    showAlertWithBrowserDialogs(fakeDialogs([false]), 'Delete?', 'Gone for good', buttons);
    expect(onDelete).not.toHaveBeenCalled();
    expect(onCancel).toHaveBeenCalledTimes(1);

    const dialogs = fakeDialogs([true]);
    showAlertWithBrowserDialogs(dialogs, 'Delete?', 'Gone for good', buttons);
    expect(dialogs.confirms).toEqual(['Delete?\n\nGone for good']);
    expect(onDelete).toHaveBeenCalledTimes(1);
  });

  it('asks each action of an action sheet in order and runs only the first accepted one', () => {
    const share = jest.fn();
    const rotate = jest.fn();
    const dialogs = fakeDialogs([false, true]);
    showAlertWithBrowserDialogs(dialogs, 'Manage sharing', undefined, [
      { text: 'Share link', onPress: share },
      { text: 'Create new link', onPress: rotate },
      { text: 'Cancel', style: 'cancel' },
    ]);
    expect(dialogs.confirms).toEqual(['Manage sharing\n\nShare link', 'Manage sharing\n\nCreate new link']);
    expect(rotate).toHaveBeenCalledTimes(1);
    expect(share).not.toHaveBeenCalled();
  });
});

describe('getWebAlertDismissButton', () => {
  it('prefers the cancel button', () => {
    const cancel = { text: 'Cancel', style: 'cancel' as const };
    expect(getWebAlertDismissButton([{ text: 'A' }, cancel, { text: 'B' }])).toBe(cancel);
  });

  it('treats the only button of a notice as the dismissal', () => {
    const ok = { text: 'OK' };
    expect(getWebAlertDismissButton([ok])).toBe(ok);
  });

  it('runs no button for a menu without cancel', () => {
    expect(getWebAlertDismissButton([{ text: 'A' }, { text: 'B' }])).toBeUndefined();
  });
});

describe('webAlertQueue', () => {
  it('shows alerts one at a time in call order', () => {
    const first = webAlertQueue.enqueue('First');
    const second = webAlertQueue.enqueue('Second');
    expect(webAlertQueue.current()?.id).toBe(first.id);
    webAlertQueue.answer(first.id, first.buttons[0]);
    expect(webAlertQueue.current()?.id).toBe(second.id);
    webAlertQueue.answer(second.id, second.buttons[0]);
    expect(webAlertQueue.current()).toBeNull();
  });

  it('gives a call without buttons a single default button and drops an empty message', () => {
    const request = webAlertQueue.enqueue('Saved', '');
    expect(request.buttons).toEqual([{}]);
    expect(request.message).toBeUndefined();
  });

  it('runs the chosen handler once, even when answered twice', () => {
    const onPress = jest.fn();
    const request = webAlertQueue.enqueue('Pick', undefined, [
      { text: 'A', onPress },
      { text: 'Cancel', style: 'cancel' },
    ]);
    webAlertQueue.answer(request.id, request.buttons[0]);
    webAlertQueue.answer(request.id, request.buttons[0]);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('removes the alert before its handler runs, so a follow-up alert shows next', () => {
    let currentDuringHandler: unknown = 'unset';
    const request = webAlertQueue.enqueue('Delete?', undefined, [
      {
        text: 'Delete',
        onPress: () => {
          currentDuringHandler = webAlertQueue.current();
          webAlertQueue.enqueue('Deleted');
        },
      },
    ]);
    webAlertQueue.answer(request.id, request.buttons[0]);
    expect(currentDuringHandler).toBeNull();
    expect(webAlertQueue.current()?.title).toBe('Deleted');
  });

  it('dismisses through the cancel button, or onDismiss when there is none', () => {
    const onCancel = jest.fn();
    const withCancel = webAlertQueue.enqueue('Pick', undefined, [
      { text: 'A' },
      { text: 'B' },
      { text: 'Cancel', style: 'cancel', onPress: onCancel },
    ]);
    webAlertQueue.dismiss(withCancel.id);
    expect(onCancel).toHaveBeenCalledTimes(1);

    const onDismiss = jest.fn();
    const action = jest.fn();
    const noCancel = webAlertQueue.enqueue('Pick', undefined, [
      { text: 'A', onPress: action },
      { text: 'B', onPress: action },
    ], { onDismiss });
    webAlertQueue.dismiss(noCancel.id);
    expect(action).not.toHaveBeenCalled();
    expect(onDismiss).toHaveBeenCalledTimes(1);
    expect(webAlertQueue.current()).toBeNull();
  });

  it('ignores an answer for an alert that is not on screen', () => {
    const onPress = jest.fn();
    webAlertQueue.enqueue('First');
    const second = webAlertQueue.enqueue('Second', undefined, [{ text: 'Go', onPress }]);
    webAlertQueue.answer(second.id, second.buttons[0]);
    expect(onPress).not.toHaveBeenCalled();
    expect(webAlertQueue.current()?.title).toBe('First');
  });
});

describe('installWebAlertPolyfill', () => {
  const platform = Platform as { OS: string };
  const originalAlert = Alert.alert;
  const global = globalThis as unknown as { window?: BrowserDialogs };
  let previousWindow: BrowserDialogs | undefined;

  beforeEach(() => {
    previousWindow = global.window;
  });

  afterEach(() => {
    platform.OS = 'ios';
    Alert.alert = originalAlert;
    global.window = previousWindow;
  });

  it('leaves Alert.alert alone on native', () => {
    installWebAlertPolyfill();
    expect(Alert.alert).toBe(originalAlert);
  });

  it('leaves Alert.alert alone on web without a window (static rendering)', () => {
    platform.OS = 'web';
    delete global.window;
    installWebAlertPolyfill();
    expect(Alert.alert).toBe(originalAlert);
  });

  it('queues alerts for the in-app host once it is mounted, without browser dialogs', () => {
    platform.OS = 'web';
    const confirmSpy = jest.fn(() => true);
    global.window = { alert: jest.fn(), confirm: confirmSpy };
    installWebAlertPolyfill();
    const unregister = webAlertQueue.registerHost();
    try {
      Alert.alert('Delete?', 'Gone', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive' },
      ]);
      expect(confirmSpy).not.toHaveBeenCalled();
      expect(webAlertQueue.current()).toMatchObject({ title: 'Delete?', message: 'Gone' });
    } finally {
      unregister();
    }
  });

  it('falls back to the browser dialogs while no host is mounted', () => {
    platform.OS = 'web';
    const confirmSpy = jest.fn(() => true);
    global.window = { alert: jest.fn(), confirm: confirmSpy };
    installWebAlertPolyfill();
    const onDelete = jest.fn();
    Alert.alert('Delete?', undefined, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: onDelete },
    ]);
    expect(confirmSpy).toHaveBeenCalledWith('Delete?');
    expect(onDelete).toHaveBeenCalledTimes(1);
    expect(webAlertQueue.current()).toBeNull();
  });
});
