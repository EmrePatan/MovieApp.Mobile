import { redirectSystemPath } from '../../app/+native-intent';
import {
  consumeShareIntakePending,
  resetShareIntakePendingForTests,
} from '@/features/share-intake/share-intake-route';

describe('+native-intent redirectSystemPath', () => {
  beforeEach(() => {
    resetShareIntakePendingForTests();
  });

  it('routes an expo-sharing URL to the share intake screen and holds it for a login', () => {
    for (const path of ['movieapp://expo-sharing', 'com.movieapp.mobile://expo-sharing?x=1']) {
      resetShareIntakePendingForTests();
      expect(redirectSystemPath({ path, initial: true })).toBe('/share-intake');
      expect(consumeShareIntakePending()).toBe(true);
      expect(consumeShareIntakePending()).toBe(false);
    }
  });

  it('does not treat other hosts or malformed paths as a share', () => {
    expect(redirectSystemPath({ path: 'movieapp://expo-sharing.evil.example', initial: false })).not.toBe(
      '/share-intake',
    );
    expect(redirectSystemPath({ path: 'https://evil.example/expo-sharing', initial: false })).not.toBe(
      '/share-intake',
    );
    expect(redirectSystemPath({ path: '/not a url', initial: false })).toBe('/not a url');
    expect(consumeShareIntakePending()).toBe(false);
  });

  it('redirects cold-start verify-email URLs to grouped auth routes', () => {
    expect(
      redirectSystemPath({
        path: 'movieapp://verify-email?token=abc123',
        initial: true,
      }),
    ).toBe('/(auth)/verify-email?token=abc123');
  });

  it('redirects warm reset-password URLs to grouped auth routes', () => {
    expect(
      redirectSystemPath({
        path: 'movieapp://reset-password?token=reset-token',
        initial: false,
      }),
    ).toBe('/(auth)/reset-password?token=reset-token');
  });

  it('redirects catalog movie URLs to grouped detail routes', () => {
    const movieId = '3fa85f64-5717-4562-b3fc-2c963f66afa6';
    expect(
      redirectSystemPath({
        path: `movieapp://movie/${movieId}`,
        initial: true,
      }),
    ).toBe(`/movie/${movieId}`);
  });

  it('redirects HTTPS tv URLs to grouped detail routes', () => {
    const tvId = '4fa85f64-5717-4562-b3fc-2c963f66afa7';
    expect(
      redirectSystemPath({
        path: `https://moviecaveapp.com/tv/${tvId}`,
        initial: false,
      }),
    ).toBe(`/tv/${tvId}`);
  });

  it('redirects shared watchlist URLs to the public watchlist screen', () => {
    const token = 'a'.repeat(32);
    expect(
      redirectSystemPath({
        path: `https://moviecaveapp.com/watchlist/${token}`,
        initial: true,
      }),
    ).toBe(`/public-watchlist/${token}`);
  });

  it('passes unrelated URLs through unchanged', () => {
    const path = 'movieapp://unknown/123';
    expect(redirectSystemPath({ path, initial: true })).toBe(path);
  });
});
