const WATCH_ROOM_PATH_PATTERN = /^\/watch\/([A-Za-z0-9_-]{32,128})(?:\/?$|[?#])/;

/** `https://…/watch/{token}` and `movieapp://watch/{token}` open the room screen. */
export function resolveWatchRoomDeepLinkRouterPath(pathOrUrl: string): string | null {
  const trimmed = pathOrUrl.trim();
  if (!trimmed) {
    return null;
  }

  let path: string;
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      path = new URL(trimmed).pathname;
    } catch {
      return null;
    }
  } else {
    const withoutScheme = trimmed.replace(/^[a-z][a-z0-9+.-]*:\/\//i, '');
    path = withoutScheme.startsWith('/') ? withoutScheme : `/${withoutScheme}`;
  }

  const token = path.match(WATCH_ROOM_PATH_PATTERN)?.[1];
  return token ? `/watch/${token}` : null;
}
