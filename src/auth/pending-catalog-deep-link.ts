import {
  captureAnonymousShareDeepLink,
  consumePendingAnonymousShareDeepLinkPath,
  ensureAnonymousShareDeepLinkListener,
  peekPendingAnonymousShareDeepLinkPath,
  resetPendingAnonymousShareDeepLinkForTests,
} from '@/auth/pending-anonymous-share-deep-link';

/** Captures shared catalog or watchlist launch URLs. */
export function captureCatalogDeepLink(url: string | null | undefined): void {
  captureAnonymousShareDeepLink(url);
}

export function peekPendingCatalogDeepLinkPath(): string | null {
  return peekPendingAnonymousShareDeepLinkPath();
}

export function consumePendingCatalogDeepLinkPath(): string | null {
  return consumePendingAnonymousShareDeepLinkPath();
}

export function resetPendingCatalogDeepLinkForTests(): void {
  resetPendingAnonymousShareDeepLinkForTests();
}

export function ensureCatalogDeepLinkListener(): void {
  ensureAnonymousShareDeepLinkListener();
}
