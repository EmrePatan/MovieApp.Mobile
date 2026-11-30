import * as Linking from 'expo-linking';
import { useCatalogDeepLinkNavigation } from '@/hooks/useCatalogDeepLinkNavigation';
import { useAuth } from '@/auth/useAuth';
import {
  captureAnonymousShareDeepLink,
  peekPendingAnonymousShareDeepLinkPath,
  resetPendingAnonymousShareDeepLinkForTests,
} from '@/auth/pending-anonymous-share-deep-link';
import { trackProductMetric } from '@/features/metrics/track-product-metric';
import { PRODUCT_METRICS } from '@/features/metrics/product-metric-types';

jest.mock('@/auth/useAuth');
jest.mock('@/features/metrics/track-product-metric', () => ({
  trackProductMetric: jest.fn(),
}));

const MOVIE_ID = '3fa85f64-5717-4562-b3fc-2c963f66afa6';
const MOVIE_URL = `movieapp://movie/${MOVIE_ID}`;
const MOVIE_PATH = `/movie/${MOVIE_ID}`;

describe('useCatalogDeepLinkNavigation', () => {
  const replace = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    resetPendingAnonymousShareDeepLinkForTests();
    (Linking.getLinkingURL as jest.Mock).mockReturnValue(null);
    (Linking.getInitialURL as jest.Mock).mockResolvedValue(null);
    (Linking.addEventListener as jest.Mock).mockImplementation(() => ({ remove: jest.fn() }));

    const expoRouter = jest.requireMock('expo-router');
    expoRouter.useRouter.mockReturnValue({ replace, push: replace });
  });

  it('opens a pending catalog path while signed out', () => {
    captureAnonymousShareDeepLink(MOVIE_URL);
    (useAuth as jest.Mock).mockReturnValue({
      isAuthenticated: false,
      isLoading: false,
    });

    useCatalogDeepLinkNavigation();

    expect(replace).toHaveBeenCalledWith(MOVIE_PATH);
    expect(trackProductMetric).toHaveBeenCalledWith(PRODUCT_METRICS.sharedContentLinkOpened);
    expect(peekPendingAnonymousShareDeepLinkPath()).toBeNull();
  });

  it('opens a sync launch URL from getLinkingURL', () => {
    (Linking.getLinkingURL as jest.Mock).mockReturnValue(
      `https://moviecaveapp.com/movie/${MOVIE_ID}`,
    );
    (useAuth as jest.Mock).mockReturnValue({
      isAuthenticated: false,
      isLoading: false,
    });

    useCatalogDeepLinkNavigation();

    expect(replace).toHaveBeenCalledWith(MOVIE_PATH);
  });

  it('does not open while auth is still loading', () => {
    captureAnonymousShareDeepLink(MOVIE_URL);
    (useAuth as jest.Mock).mockReturnValue({
      isAuthenticated: false,
      isLoading: true,
    });

    useCatalogDeepLinkNavigation();

    expect(replace).not.toHaveBeenCalled();
    expect(peekPendingAnonymousShareDeepLinkPath()).toBe(MOVIE_PATH);
  });
});
