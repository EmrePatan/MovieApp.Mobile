import * as Linking from 'expo-linking';
import { useWatchlistShareDeepLinkNavigation } from '@/hooks/useWatchlistShareDeepLinkNavigation';
import { useAuth } from '@/auth/useAuth';
import { trackProductMetric } from '@/features/metrics/track-product-metric';
import { PRODUCT_METRICS } from '@/features/metrics/product-metric-types';

jest.mock('@/auth/useAuth');
jest.mock('@/features/metrics/track-product-metric', () => ({
  trackProductMetric: jest.fn(),
}));

const TOKEN = 'a'.repeat(32);
const SHARE_URL = `https://moviecaveapp.com/watchlist/${TOKEN}`;
const SHARE_PATH = `/public-watchlist/${TOKEN}`;

describe('useWatchlistShareDeepLinkNavigation', () => {
  const push = jest.fn();
  let urlHandler: ((event: { url: string }) => void) | undefined;

  beforeEach(() => {
    jest.clearAllMocks();
    urlHandler = undefined;
    (Linking.addEventListener as jest.Mock).mockImplementation((_event, handler) => {
      urlHandler = handler;
      return { remove: jest.fn() };
    });

    const expoRouter = jest.requireMock('expo-router');
    expoRouter.useRouter.mockReturnValue({ push });
  });

  it('opens warm watchlist share links without requiring auth', () => {
    (useAuth as jest.Mock).mockReturnValue({
      isAuthenticated: false,
      isLoading: false,
    });

    useWatchlistShareDeepLinkNavigation();
    urlHandler?.({ url: SHARE_URL });

    expect(push).toHaveBeenCalledWith(SHARE_PATH);
    expect(trackProductMetric).toHaveBeenCalledWith(PRODUCT_METRICS.sharedContentLinkOpened);
  });

  it('does not attach while auth is still loading', () => {
    (useAuth as jest.Mock).mockReturnValue({
      isAuthenticated: false,
      isLoading: true,
    });

    useWatchlistShareDeepLinkNavigation();

    expect(Linking.addEventListener).not.toHaveBeenCalled();
  });
});
