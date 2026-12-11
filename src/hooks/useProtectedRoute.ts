import { useEffect } from 'react';
import { useRouter, useSegments } from 'expo-router';
import {
  isAnonymousShareRoute,
  isAuthEntryScreen,
  isTokenAuthFlowScreen,
} from '@/auth/auth-route-policy';
import { isAuthDeepLinkRestorePending } from '@/auth/pending-auth-deep-link';
import {
  consumePendingAnonymousShareDeepLinkPath,
  peekPendingAnonymousShareDeepLinkPath,
} from '@/auth/pending-anonymous-share-deep-link';
import { consumeShareIntakePending } from '@/features/share-intake/share-intake-route';
import { traceAuthDeepLink } from '@/auth/auth-deep-link-trace';
import { useAuth } from '@/auth/useAuth';

/**
 * Central route protection for authenticated vs unauthenticated flows.
 */
export function useProtectedRoute(): void {
  const { isAuthenticated, isLoading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (isLoading || isAuthDeepLinkRestorePending()) {
      if (isAuthDeepLinkRestorePending()) {
        traceAuthDeepLink('guard_blocked', {
          segment: (segments as string[]).join('/'),
        });
      }
      return;
    }

    const segmentList = segments as string[];
    const inAuthGroup = segmentList[0] === '(auth)';
    const authScreen = segmentList[1];

    if (!isAuthenticated && inAuthGroup && isTokenAuthFlowScreen(authScreen)) {
      return;
    }

    // Cold-start share links often land on index/login before the target route.
    // Honor the pending path for guests instead of bouncing to login.
    if (!isAuthenticated) {
      const pendingSharePath = peekPendingAnonymousShareDeepLinkPath();
      if (pendingSharePath && !isAnonymousShareRoute(segmentList)) {
        consumePendingAnonymousShareDeepLinkPath();
        router.replace(pendingSharePath);
        return;
      }

      if (isAnonymousShareRoute(segmentList)) {
        return;
      }

      if (!inAuthGroup) {
        router.replace('/(auth)/login');
        return;
      }
    }

    if (isAuthenticated) {
      // A share that arrived while signed out: continue to it now that there is a session.
      if (!segmentList.includes('share-intake') && consumeShareIntakePending()) {
        router.replace('/share-intake');
        return;
      }

      const pendingSharePath = consumePendingAnonymousShareDeepLinkPath();
      if (pendingSharePath) {
        router.replace(pendingSharePath);
        return;
      }
    }

    if (isAuthenticated && inAuthGroup && isAuthEntryScreen(authScreen)) {
      router.replace('/(tabs)/home');
    }
  }, [isAuthenticated, isLoading, router, segments]);
}
