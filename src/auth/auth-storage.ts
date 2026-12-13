import { Platform } from 'react-native';
import * as SecureStore from '@/storage/secure-storage';

const ACCESS_TOKEN_KEY = 'movieapp.access_token';
const REFRESH_TOKEN_KEY = 'movieapp.refresh_token';

/**
 * On web the session is not persisted in page storage: the refresh token is an HttpOnly cookie and
 * the access token stays in memory, so a script on the page cannot read either one.
 */
const persistsTokens = () => Platform.OS !== 'web';

export async function saveAccessToken(token: string): Promise<void> {
  if (!persistsTokens()) {
    return;
  }

  await SecureStore.setItemAsync(ACCESS_TOKEN_KEY, token);
}

export async function getAccessToken(): Promise<string | null> {
  if (!persistsTokens()) {
    return null;
  }

  return SecureStore.getItemAsync(ACCESS_TOKEN_KEY);
}

export async function removeAccessToken(): Promise<void> {
  await SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY);
}

export async function saveRefreshToken(token: string): Promise<void> {
  if (!persistsTokens()) {
    return;
  }

  await SecureStore.setItemAsync(REFRESH_TOKEN_KEY, token);
}

export async function getRefreshToken(): Promise<string | null> {
  if (!persistsTokens()) {
    return null;
  }

  return SecureStore.getItemAsync(REFRESH_TOKEN_KEY);
}

export async function removeRefreshToken(): Promise<void> {
  await SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY);
}
