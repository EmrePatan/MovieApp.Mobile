import { useLayoutEffect } from 'react';
import * as Linking from 'expo-linking';
import { useRouter } from 'expo-router';
import { resolveWatchlistShareDeepLinkRouterPath } from '@/auth/watchlist-share-deep-link-route';
import { PRODUCT_METRICS } from '@/features/metrics/product-metric-types';
import { trackProductMetric } from '@/features/metrics/track-product-metric';
import { useAuth } from '@/auth/useAuth';

/**
 * Warm shared-watchlist links open the public screen without a login wall.
 * Cold-start mapping lives in `+native-intent.tsx`.
 */
export function useWatchlistShareDeepLinkNavigation(): void {
  const router = useRouter();
  const { isLoading } = useAuth();

  useLayoutEffect(() => {
    if (isLoading) {
      return;
    }

    const subscription = Linking.addEventListener('url', ({ url }) => {
      const path = resolveWatchlistShareDeepLinkRouterPath(url);
      if (!path) {
        return;
      }

      trackProductMetric(PRODUCT_METRICS.sharedContentLinkOpened);
      router.push(path);
    });

    return () => {
      subscription.remove();
    };
  }, [isLoading, router]);
}
