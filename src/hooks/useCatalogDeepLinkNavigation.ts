import { useLayoutEffect } from 'react';
import * as Linking from 'expo-linking';
import { useRouter } from 'expo-router';
import {
  consumePendingAnonymousShareDeepLinkPath,
  resolveAnonymousShareRouterPath,
} from '@/auth/pending-anonymous-share-deep-link';
import { PRODUCT_METRICS } from '@/features/metrics/product-metric-types';
import { trackProductMetric } from '@/features/metrics/track-product-metric';
import { useAuth } from '@/auth/useAuth';

function openSharePath(
  router: { replace: (path: string) => void },
  path: string | null | undefined,
): void {
  if (!path) {
    return;
  }

  trackProductMetric(PRODUCT_METRICS.sharedContentLinkOpened);
  router.replace(path);
}

/**
 * Opens shared catalog/watchlist URLs without requiring a session.
 * Sync launch URL + async getInitialURL cover the cold-start race with login.
 */
export function useCatalogDeepLinkNavigation(): void {
  const router = useRouter();
  const { isLoading } = useAuth();

  useLayoutEffect(() => {
    if (isLoading) {
      return;
    }

    openSharePath(router, consumePendingAnonymousShareDeepLinkPath());

    const launchUrl = Linking.getLinkingURL?.() ?? null;
    openSharePath(router, resolveAnonymousShareRouterPath(launchUrl));

    void Linking.getInitialURL().then((url) => {
      openSharePath(router, resolveAnonymousShareRouterPath(url));
    });

    const subscription = Linking.addEventListener('url', ({ url }) => {
      openSharePath(router, resolveAnonymousShareRouterPath(url));
    });

    return () => {
      subscription.remove();
    };
  }, [isLoading, router]);
}
