const PROFILE_PATH_PATTERN = /^\/u\/([A-Za-z0-9_]{1,64})\/?$/;

function parseProfilePath(pathname: string): string | null {
  const normalized = pathname.startsWith('/') ? pathname : `/${pathname}`;
  const match = normalized.match(PROFILE_PATH_PATTERN);
  return match?.[1] ? match[1].toLowerCase() : null;
}

/** Reads the handle out of moviecaveapp.com/u/<handle> (https link or in-app path). */
export function parseProfileShareDeepLink(pathOrUrl: string): string | null {
  const trimmed = pathOrUrl.trim();
  if (!trimmed) {
    return null;
  }

  if (trimmed.includes('://')) {
    try {
      const url = new URL(trimmed);
      if (url.protocol === 'http:' || url.protocol === 'https:') {
        return parseProfilePath(url.pathname);
      }
    } catch {
      return null;
    }
  }

  const withoutScheme = trimmed.replace(/^[a-z][a-z0-9+.-]*:\/\//i, '').split(/[?#]/)[0] ?? '';
  return parseProfilePath(withoutScheme.startsWith('/') ? withoutScheme : `/${withoutScheme}`);
}

export function buildProfileShareRouterPath(handle: string): string {
  return `/u/${encodeURIComponent(handle)}`;
}

export function resolveProfileShareDeepLinkRouterPath(pathOrUrl: string): string | null {
  const handle = parseProfileShareDeepLink(pathOrUrl);
  return handle ? buildProfileShareRouterPath(handle) : null;
}
