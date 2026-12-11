import { resolveAuthDeepLinkRouterPath } from '@/auth/auth-deep-link-route';
import { traceAuthDeepLink } from '@/auth/auth-deep-link-trace';
import { resolveCatalogDeepLinkRouterPath } from '@/auth/catalog-deep-link-route';
import { resolveInviteDeepLinkRouterPath } from '@/auth/invite-deep-link';
import { captureAnonymousShareDeepLink } from '@/auth/pending-anonymous-share-deep-link';
import { resolveProfileShareDeepLinkRouterPath } from '@/auth/profile-share-deep-link';
import { resolveWatchRoomDeepLinkRouterPath } from '@/auth/watch-room-deep-link';
import { resolveWatchlistShareDeepLinkRouterPath } from '@/auth/watchlist-share-deep-link-route';
import {
  markShareIntakePending,
  resolveShareIntakeRouterPath,
} from '@/features/share-intake/share-intake-route';

/**
 * Expo Router entry point for standalone iOS/Android cold-start URLs.
 * Maps custom-scheme auth links to grouped auth routes before router matching.
 */
export function redirectSystemPath({
  path,
  initial,
}: {
  path: string;
  initial: boolean;
}): string {
  // A film or show shared from another app (expo-sharing). The payload is read on the screen.
  const shareIntakePath = resolveShareIntakeRouterPath(path);
  if (shareIntakePath) {
    markShareIntakePending();
    return shareIntakePath;
  }

  const watchRoomPath = resolveWatchRoomDeepLinkRouterPath(path);
  if (watchRoomPath) {
    captureAnonymousShareDeepLink(path);
    return watchRoomPath;
  }

  const invitePath = resolveInviteDeepLinkRouterPath(path);
  if (invitePath) {
    captureAnonymousShareDeepLink(path);
    return invitePath;
  }

  const watchlistSharePath = resolveWatchlistShareDeepLinkRouterPath(path);
  if (watchlistSharePath) {
    captureAnonymousShareDeepLink(path);
    return watchlistSharePath;
  }

  const profilePath = resolveProfileShareDeepLinkRouterPath(path);
  if (profilePath) {
    captureAnonymousShareDeepLink(path);
    return profilePath;
  }

  const catalogPath = resolveCatalogDeepLinkRouterPath(path);
  if (catalogPath) {
    captureAnonymousShareDeepLink(path);
    return catalogPath;
  }

  const redirected = resolveAuthDeepLinkRouterPath(path);
  if (!redirected) {
    return path;
  }

  traceAuthDeepLink('native_intent_redirect', {
    initial,
    hasUrl: true,
    flow: redirected.includes('verify-email') ? 'verify-email' : 'reset-password',
  });

  return redirected;
}
