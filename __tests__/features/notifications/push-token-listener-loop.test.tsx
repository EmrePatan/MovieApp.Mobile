import { act, render } from '@testing-library/react-native';
import * as Notifications from 'expo-notifications';
import { Text } from 'react-native';
import { registerPushDevice } from '@/features/follows/api/push-devices-api';
import { resetPushPermissionRequestState } from '@/features/follows/services/push-device-service';
import { NotificationBootstrapProvider } from '@/features/notifications/services/notification-bootstrap';

jest.unmock('@/features/follows/services/push-device-service');

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn() }),
}));

jest.mock('@tanstack/react-query', () => ({
  useQueryClient: () => ({ invalidateQueries: jest.fn() }),
}));

jest.mock('@/auth/useAuth', () => ({
  useAuth: () => ({ isAuthenticated: true, isLoading: false, user: { id: 'user-1' } }),
}));

jest.mock('expo-constants', () => ({
  __esModule: true,
  default: { expoConfig: { extra: { eas: { projectId: 'test-project-id' } } } },
}));

jest.mock('expo-device', () => ({ isDevice: true }));

type MockTokenListener = (mockToken: unknown) => void;

// Mirrors the native module: reading the device token also notifies the token listeners.
jest.mock('expo-notifications', () => {
  const listeners = new Set<MockTokenListener>();
  const deviceToken = { type: 'ios', data: 'apns-token' };
  let nativeReads = 0;

  return {
    setNotificationHandler: jest.fn(),
    addNotificationReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
    addNotificationResponseReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
    getLastNotificationResponseAsync: jest.fn().mockResolvedValue(null),
    getPermissionsAsync: jest.fn().mockResolvedValue({ status: 'granted' }),
    requestPermissionsAsync: jest.fn(),
    addPushTokenListener: jest.fn((listener: MockTokenListener) => {
      listeners.add(listener);
      return { remove: () => listeners.delete(listener) };
    }),
    getExpoPushTokenAsync: jest.fn(async (options?: { devicePushToken?: unknown }) => {
      // The cap lets a regression fail the assertions instead of hanging the run.
      if (!options?.devicePushToken && nativeReads < 20) {
        nativeReads += 1;
        setTimeout(() => listeners.forEach((listener) => listener(deviceToken)), 0);
      }
      return { data: 'ExponentPushToken[abcdefghijklmnopqrstuvwxyz123456]' };
    }),
  };
});

jest.mock('@/features/social/api/social-api', () => ({
  markSocialNotificationRead: jest.fn(),
}));

jest.mock('@/features/notifications/api/notifications-api', () => ({
  markNotificationRead: jest.fn(),
}));

jest.mock('@/features/follows/api/push-devices-api', () => ({
  registerPushDevice: jest.fn(),
  unregisterPushDevice: jest.fn(),
}));

jest.mock('@/features/follows/services/push-device-storage', () => ({
  saveRegisteredExpoPushToken: jest.fn(),
  getStoredExpoPushToken: jest.fn(),
  clearStoredExpoPushToken: jest.fn(),
}));

describe('push token listener', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    resetPushPermissionRequestState();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('does not re-register in a loop when reading the token notifies the listener', async () => {
    await render(
      <NotificationBootstrapProvider>
        <Text>app</Text>
      </NotificationBootstrapProvider>,
    );

    for (let tick = 0; tick < 50; tick += 1) {
      await act(async () => {
        await jest.advanceTimersByTimeAsync(10);
      });
    }

    // One registration on sign-in, one for the token event that sign-in read raises.
    expect(registerPushDevice).toHaveBeenCalledTimes(2);
    expect(Notifications.getExpoPushTokenAsync).toHaveBeenLastCalledWith({
      projectId: 'test-project-id',
      devicePushToken: { type: 'ios', data: 'apns-token' },
    });
  });
});
