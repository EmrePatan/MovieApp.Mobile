function encodePathSegment(value: string): string {
  return encodeURIComponent(value);
}

export function buildWatchlistsPath(): string {
  return '/api/watchlists';
}

/** Owned lists followed by lists shared with the user. The plain path returns owned lists only. */
export function buildWatchlistsIncludingSharedPath(): string {
  return '/api/watchlists?includeShared=true';
}

export function buildWatchlistMembersPath(watchlistId: string): string {
  return `/api/watchlists/${encodePathSegment(watchlistId)}/members`;
}

export function buildWatchlistMemberPath(watchlistId: string, userId: string): string {
  return `/api/watchlists/${encodePathSegment(watchlistId)}/members/${encodePathSegment(userId)}`;
}

export function buildWatchlistInvitationsPath(): string {
  return '/api/watchlists/invitations';
}

export function buildWatchlistInvitationActionPath(
  watchlistId: string,
  action: 'accept' | 'decline',
): string {
  return `/api/watchlists/invitations/${encodePathSegment(watchlistId)}/${action}`;
}

export function buildWatchlistMembershipPath(
  mediaType: 'movie' | 'tv',
  contentId: string,
): string {
  // includeShared: a title on a list shared with the user counts as "in a list" too.
  const params = new URLSearchParams({
    mediaType,
    contentId,
    includeShared: 'true',
  });

  return `/api/watchlists/membership?${params.toString()}`;
}

export function buildWatchlistPath(watchlistId: string): string {
  return `/api/watchlists/${encodePathSegment(watchlistId)}`;
}

export function buildWatchlistItemsPath(
  watchlistId: string,
  page = 1,
  pageSize = 20,
  mediaType: string = 'all',
  sort: string = 'recentlyAdded',
): string {
  const params = new URLSearchParams({
    mediaType,
    sort,
    page: String(page),
    pageSize: String(pageSize),
  });

  return `/api/watchlists/${encodePathSegment(watchlistId)}/items?${params.toString()}`;
}

export function buildAddMovieToWatchlistPath(
  watchlistId: string,
  movieId: string,
): string {
  return `/api/watchlists/${encodePathSegment(watchlistId)}/movies/${encodePathSegment(movieId)}`;
}

export function buildRemoveMovieFromWatchlistPath(
  watchlistId: string,
  movieId: string,
): string {
  return `/api/watchlists/${encodePathSegment(watchlistId)}/movies/${encodePathSegment(movieId)}`;
}

export function buildAddTvToWatchlistPath(
  watchlistId: string,
  tvShowId: string,
): string {
  return `/api/watchlists/${encodePathSegment(watchlistId)}/tvshows/${encodePathSegment(tvShowId)}`;
}

export function buildRemoveTvFromWatchlistPath(
  watchlistId: string,
  tvShowId: string,
): string {
  return `/api/watchlists/${encodePathSegment(watchlistId)}/tvshows/${encodePathSegment(tvShowId)}`;
}
