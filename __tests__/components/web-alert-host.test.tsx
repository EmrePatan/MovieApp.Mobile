import { act, fireEvent, render } from '@testing-library/react-native';
import { Platform, StyleSheet, type AlertButton } from 'react-native';
import { WebAlertDialog, WebAlertHost } from '@/components/feedback/WebAlertHost';
import { colors } from '@/theme/colors';
import { webAlertQueue, type WebAlertRequest } from '@/utils/web-alert-polyfill';

function request(buttons: AlertButton[], message?: string): WebAlertRequest {
  return { id: 1, title: 'Manage sharing', message, buttons };
}

afterEach(() => {
  webAlertQueue.reset();
});

describe('WebAlertDialog', () => {
  const shareMenu: AlertButton[] = [
    { text: 'Share link' },
    { text: 'Copy link' },
    { text: 'Create new link' },
    { text: 'Turn off sharing', style: 'destructive' },
    { text: 'Cancel', style: 'cancel' },
  ];

  it('lists title, message and every option at once, with cancel apart', () => {
    const screen = render(
      <WebAlertDialog
        request={request(shareMenu, 'Anyone with the link can view')}
        onAnswer={jest.fn()}
        onDismiss={jest.fn()}
      />,
    );
    expect(screen.getByText('Manage sharing')).toBeTruthy();
    expect(screen.getByText('Anyone with the link can view')).toBeTruthy();
    for (const label of ['Share link', 'Copy link', 'Create new link', 'Turn off sharing']) {
      expect(screen.getByRole('button', { name: label })).toBeTruthy();
    }
    expect(screen.getByTestId('web-alert-cancel')).toBeTruthy();
    expect(screen.getByTestId('web-alert-dialog').props.role).toBe('alertdialog');
  });

  it('answers with the chosen option', () => {
    const onAnswer = jest.fn();
    const screen = render(
      <WebAlertDialog request={request(shareMenu)} onAnswer={onAnswer} onDismiss={jest.fn()} />,
    );
    fireEvent.press(screen.getByText('Create new link'));
    expect(onAnswer).toHaveBeenCalledWith(shareMenu[2]);
  });

  it('draws destructive options red', () => {
    const screen = render(
      <WebAlertDialog request={request(shareMenu)} onAnswer={jest.fn()} onDismiss={jest.fn()} />,
    );
    const color = (label: string) => StyleSheet.flatten(screen.getByText(label).props.style).color;
    expect(color('Turn off sharing')).toBe(colors.error);
    expect(color('Share link')).not.toBe(colors.error);
  });

  it('dismisses on a backdrop click', () => {
    const onDismiss = jest.fn();
    const screen = render(
      <WebAlertDialog request={request(shareMenu)} onAnswer={jest.fn()} onDismiss={onDismiss} />,
    );
    fireEvent.press(screen.getByTestId('web-alert-backdrop', { includeHiddenElements: true }));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('shows a cancel + one action as a confirm with real labels', () => {
    const onAnswer = jest.fn();
    const cancel: AlertButton = { text: 'Keep invite', style: 'cancel' };
    const revoke: AlertButton = { text: 'Cancel invite', style: 'destructive' };
    const screen = render(
      <WebAlertDialog request={request([cancel, revoke])} onAnswer={onAnswer} onDismiss={jest.fn()} />,
    );
    expect(screen.getByRole('button', { name: 'Cancel invite' })).toBeTruthy();
    fireEvent.press(screen.getByTestId('web-alert-cancel'));
    expect(onAnswer).toHaveBeenCalledWith(cancel);
  });

  it('labels a button without text OK', () => {
    const screen = render(
      <WebAlertDialog request={request([{}])} onAnswer={jest.fn()} onDismiss={jest.fn()} />,
    );
    expect(screen.getByRole('button', { name: 'OK' })).toBeTruthy();
  });
});

describe('WebAlertHost', () => {
  const originalOS = Platform.OS;

  afterEach(() => {
    Object.defineProperty(Platform, 'OS', { value: originalOS, configurable: true });
  });

  it('renders nothing and registers no host on native', () => {
    const screen = render(<WebAlertHost />);
    expect(webAlertQueue.hasHost()).toBe(false);
    expect(screen.toJSON()).toBeNull();
  });

  describe('on web', () => {
    beforeEach(() => {
      Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true });
    });

    it('shows queued alerts in order and runs only the chosen handler', () => {
      const screen = render(<WebAlertHost />);
      expect(webAlertQueue.hasHost()).toBe(true);

      const share = jest.fn();
      const disable = jest.fn();
      const cancel = jest.fn();
      act(() => {
        webAlertQueue.enqueue('Manage sharing', undefined, [
          { text: 'Share link', onPress: share },
          { text: 'Turn off sharing', style: 'destructive', onPress: disable },
          { text: 'Cancel', style: 'cancel', onPress: cancel },
        ]);
        webAlertQueue.enqueue('Second alert');
      });
      expect(screen.getByText('Manage sharing')).toBeTruthy();
      expect(screen.queryByText('Second alert')).toBeNull();

      fireEvent.press(screen.getByText('Turn off sharing'));
      expect(disable).toHaveBeenCalledTimes(1);
      expect(share).not.toHaveBeenCalled();
      expect(cancel).not.toHaveBeenCalled();

      expect(screen.getByText('Second alert')).toBeTruthy();
      fireEvent.press(screen.getByRole('button', { name: 'OK' }));
      expect(screen.queryByText('Second alert')).toBeNull();
      expect(webAlertQueue.current()).toBeNull();
    });

    it('closes a button without onPress and runs cancel on a backdrop click', () => {
      const screen = render(<WebAlertHost />);
      const cancel = jest.fn();
      act(() => {
        webAlertQueue.enqueue('Notice', 'Saved', [{ text: 'Fine' }]);
      });
      fireEvent.press(screen.getByText('Fine'));
      expect(screen.queryByText('Notice')).toBeNull();

      act(() => {
        webAlertQueue.enqueue('Leave?', undefined, [
          { text: 'Cancel', style: 'cancel', onPress: cancel },
          { text: 'Leave', style: 'destructive' },
        ]);
      });
      fireEvent.press(screen.getByTestId('web-alert-backdrop', { includeHiddenElements: true }));
      expect(cancel).toHaveBeenCalledTimes(1);
      expect(screen.queryByText('Leave?')).toBeNull();
    });
  });
});
