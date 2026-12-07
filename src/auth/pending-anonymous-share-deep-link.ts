import * as Linking from 'expo-linking';
import { resolveCatalogDeepLinkRouterPath } from '@/auth/catalog-deep-link-route';
import { resolveInviteDeepLinkRouterPath } from '@/auth/invite-deep-link';
import { resolveProfileShareDeepLinkRouterPath } from '@/auth/profile-share-deep-link';
import { resolveWatchRoomDeepLinkRouterPath } from '@/auth/watch-room-deep-link';
import { resolveWatchlistShareDeepLinkRouterPath } from '@/auth/watchlist-share-deep-link-route';

let pendingAnonymousSharePath: string | null = null;
let listenerInitialized = false;

export function resolveAnonymousShareRouterPath(url: string | null | undefined): string | null {
  const trimmed = url?.trim();
  if (!trimmed) {
    return null;
  }

  return (
    resolveWatchRoomDeepLinkRouterPath(trimmed) ??
    resolveInviteDeepLinkRouterPath(trimmed) ??
    resolveWatchlistShareDeepLinkRouterPath(trimmed) ??
    resolveProfileShareDeepLinkRouterPath(trimmed) ??
    resolveCatalogDeepLinkRouterPath(trimmed)
  );
}

function readLaunchShareUrl(): string | null {
  return Linking.getLinkingURL?.() ?? null;
}

/** Store a shared list/title path so cold start cannot lose it to the login wall. */
export function captureAnonymousShareDeepLink(url: string | null | undefined): void {
  const path = resolveAnonymousShareRouterPath(url);
  if (!path) {
    return;
  }

  pendingAnonymousSharePath = path;
}

export function peekPendingAnonymousShareDeepLinkPath(): string | null {
  return pendingAnonymousSharePath;
}

export function consumePendingAnonymousShareDeepLinkPath(): string | null {
  const path = pendingAnonymousSharePath;
  pendingAnonymousSharePath = null;
  return path;
}

export function resetPendingAnonymousShareDeepLinkForTests(): void {
  pendingAnonymousSharePath = null;
  listenerInitialized = false;
}

/**
 * Capture launch share URLs as early as auth deep links do.
 * `getLinkingURL` is sync on iOS; `getInitialURL` covers the async fallback.
 */
export function ensureAnonymousShareDeepLinkListener(): void {
  if (listenerInitialized) {
    return;
  }

  listenerInitialized = true;

  captureAnonymousShareDeepLink(readLaunchShareUrl());

  void Linking.getInitialURL().then((url) => {
    if (!pendingAnonymousSharePath) {
      captureAnonymousShareDeepLink(url);
    }
  });

  Linking.addEventListener('url', ({ url }) => {
    captureAnonymousShareDeepLink(url);
  });
}
