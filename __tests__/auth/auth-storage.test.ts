import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import {
  getAccessToken,
  getRefreshToken,
  removeAccessToken,
  saveAccessToken,
  saveRefreshToken,
} from '@/auth/auth-storage';

jest.mock('react-native', () => ({ Platform: { OS: 'ios' } }));

describe('auth storage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('stores the access token in SecureStore', async () => {
    await saveAccessToken('jwt-token');

    expect(SecureStore.setItemAsync).toHaveBeenCalledWith('movieapp.access_token', 'jwt-token');
  });

  it('reads the access token from SecureStore', async () => {
    (SecureStore.getItemAsync as jest.Mock).mockResolvedValue('jwt-token');

    await expect(getAccessToken()).resolves.toBe('jwt-token');
  });

  it('removes the access token from SecureStore', async () => {
    await removeAccessToken();

    expect(SecureStore.deleteItemAsync).toHaveBeenCalledWith('movieapp.access_token');
  });

  describe('on web', () => {
    beforeEach(() => {
      Platform.OS = 'web';
    });

    afterEach(() => {
      Platform.OS = 'ios';
    });

    it('keeps tokens out of page storage', async () => {
      await saveAccessToken('jwt-token');
      await saveRefreshToken('refresh-token');

      expect(SecureStore.setItemAsync).not.toHaveBeenCalled();
      await expect(getAccessToken()).resolves.toBeNull();
      await expect(getRefreshToken()).resolves.toBeNull();
    });

    it('still removes tokens left by older web builds', async () => {
      const store = new Map([['movieapp.access_token', 'old']]);
      const original = globalThis.localStorage;
      Object.defineProperty(globalThis, 'localStorage', {
        configurable: true,
        value: { removeItem: (key: string) => store.delete(key) },
      });

      try {
        await removeAccessToken();
        expect(store.has('movieapp.access_token')).toBe(false);
      } finally {
        Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: original });
      }
    });
  });
});
