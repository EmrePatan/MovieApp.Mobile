import { useLayoutEffect } from 'react';
import * as Linking from 'expo-linking';
import { useRouter } from 'expo-router';
import { resolveCatalogDeepLinkRouterPath } from '@/auth/catalog-deep-link-route';
import { consumePendingCatalogDeepLinkPath } from '@/auth/pending-catalog-deep-link';
import { PRODUCT_METRICS } from '@/features/metrics/product-metric-types';
import { trackProductMetric } from '@/features/metrics/track-product-metric';
import { useAuth } from '@/auth/useAuth';

export function useCatalogDeepLinkNavigation(): void {
  const router = useRouter();
  const { isLoading } = useAuth();

  useLayoutEffect(() => {
    if (isLoading) {
      return;
    }

    const openPending = () => {
      // Shared title links are readable without a session; open immediately.
      const pendingPath = consumePendingCatalogDeepLinkPath();
      if (!pendingPath) {
        return;
      }

      trackProductMetric(PRODUCT_METRICS.sharedContentLinkOpened);
      router.push(pendingPath);
    };

    openPending();

    const subscription = Linking.addEventListener('url', ({ url }) => {
      const path = resolveCatalogDeepLinkRouterPath(url);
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
