import * as Linking from 'expo-linking';
import {
  captureAnonymousShareDeepLink,
  consumePendingAnonymousShareDeepLinkPath,
  ensureAnonymousShareDeepLinkListener,
  peekPendingAnonymousShareDeepLinkPath,
  resetPendingAnonymousShareDeepLinkForTests,
} from '@/auth/pending-anonymous-share-deep-link';

const MOVIE_ID = '3fa85f64-5717-4562-b3fc-2c963f66afa6';
const TOKEN = 'a'.repeat(32);

describe('pending-anonymous-share-deep-link', () => {
  beforeEach(() => {
    resetPendingAnonymousShareDeepLinkForTests();
    (Linking.getLinkingURL as jest.Mock).mockReturnValue(null);
    (Linking.getInitialURL as jest.Mock).mockResolvedValue(null);
  });

  it('captures catalog and watchlist share URLs', () => {
    captureAnonymousShareDeepLink(`https://moviecaveapp.com/movie/${MOVIE_ID}`);
    expect(peekPendingAnonymousShareDeepLinkPath()).toBe(`/movie/${MOVIE_ID}`);
    expect(consumePendingAnonymousShareDeepLinkPath()).toBe(`/movie/${MOVIE_ID}`);
    expect(peekPendingAnonymousShareDeepLinkPath()).toBeNull();

    captureAnonymousShareDeepLink(`https://moviecaveapp.com/watchlist/${TOKEN}`);
    expect(peekPendingAnonymousShareDeepLinkPath()).toBe(`/public-watchlist/${TOKEN}`);
  });

  it('reads launch URLs synchronously via getLinkingURL', () => {
    (Linking.getLinkingURL as jest.Mock).mockReturnValue(
      `https://moviecaveapp.com/movie/${MOVIE_ID}`,
    );

    ensureAnonymousShareDeepLinkListener();

    expect(peekPendingAnonymousShareDeepLinkPath()).toBe(`/movie/${MOVIE_ID}`);
  });
});
