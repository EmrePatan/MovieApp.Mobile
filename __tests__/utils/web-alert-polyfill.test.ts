import { Alert, Platform } from 'react-native';
import {
  installWebAlertPolyfill,
  showAlertWithBrowserDialogs,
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

describe('showAlertWithBrowserDialogs', () => {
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

  it('runs a single button without cancel after the notice', () => {
    const onOk = jest.fn();
    const dialogs = fakeDialogs();
    showAlertWithBrowserDialogs(dialogs, 'Saved', undefined, [{ text: 'OK', onPress: onOk }]);
    expect(dialogs.alerts).toEqual(['Saved']);
    expect(onOk).toHaveBeenCalledTimes(1);
  });

  it('asks each action of an action sheet in order and runs only the first accepted one', () => {
    const share = jest.fn();
    const rotate = jest.fn();
    const disable = jest.fn();
    const cancel = jest.fn();
    const dialogs = fakeDialogs([false, true]);
    showAlertWithBrowserDialogs(dialogs, 'Manage sharing', undefined, [
      { text: 'Share link', onPress: share },
      { text: 'Create new link', onPress: rotate },
      { text: 'Disable sharing', style: 'destructive', onPress: disable },
      { text: 'Cancel', style: 'cancel', onPress: cancel },
    ]);
    expect(dialogs.confirms).toEqual(['Manage sharing\n\nShare link', 'Manage sharing\n\nCreate new link']);
    expect(rotate).toHaveBeenCalledTimes(1);
    expect(share).not.toHaveBeenCalled();
    expect(disable).not.toHaveBeenCalled();
    expect(cancel).not.toHaveBeenCalled();
  });

  it('runs cancel when every action of an action sheet is declined', () => {
    const cancel = jest.fn();
    const action = jest.fn();
    showAlertWithBrowserDialogs(fakeDialogs(), 'Pick', undefined, [
      { text: 'A', onPress: action },
      { text: 'B', onPress: action },
      { text: 'Cancel', style: 'cancel', onPress: cancel },
    ]);
    expect(action).not.toHaveBeenCalled();
    expect(cancel).toHaveBeenCalledTimes(1);
  });
});

describe('installWebAlertPolyfill', () => {
  const platform = Platform as { OS: string };
  const originalAlert = Alert.alert;

  afterEach(() => {
    platform.OS = 'ios';
    Alert.alert = originalAlert;
  });

  it('leaves Alert.alert alone on native', () => {
    installWebAlertPolyfill();
    expect(Alert.alert).toBe(originalAlert);
  });

  it('routes Alert.alert to the browser dialogs on web', () => {
    platform.OS = 'web';
    const global = globalThis as unknown as { window?: BrowserDialogs };
    const previousWindow = global.window;
    const confirmSpy = jest.fn(() => true);
    global.window = { alert: jest.fn(), confirm: confirmSpy };
    try {
      installWebAlertPolyfill();
      const onDelete = jest.fn();
      Alert.alert('Delete?', undefined, [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: onDelete },
      ]);
      expect(confirmSpy).toHaveBeenCalledWith('Delete?');
      expect(onDelete).toHaveBeenCalledTimes(1);
    } finally {
      global.window = previousWindow;
    }
  });
});
