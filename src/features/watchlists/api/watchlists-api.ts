import { api } from '@/api/client';
import {
  buildAddMovieToWatchlistPath,
  buildAddTvToWatchlistPath,
  buildRemoveMovieFromWatchlistPath,
  buildRemoveTvFromWatchlistPath,
  buildWatchlistInvitationActionPath,
  buildWatchlistInvitationsPath,
  buildWatchlistItemsPath,
  buildWatchlistMemberPath,
  buildWatchlistMembersPath,
  buildWatchlistMembershipPath,
  buildWatchlistPath,
  buildWatchlistsIncludingSharedPath,
  buildWatchlistsPath,
} from './routes';
import type { WatchlistItemsQueryParams } from '../utils/watchlist-items-query';
import {
  toWatchlistItemsMediaTypeQuery,
  toWatchlistItemsSortQuery,
} from '../utils/watchlist-items-query';
import type {
  CreateWatchlistRequest,
  UpdateWatchlistRequest,
  WatchlistDetailResponse,
  WatchlistInvitation,
  WatchlistItemsResponse,
  WatchlistMembersResponse,
  WatchlistMembershipResponse,
  WatchlistContentType,
  WatchlistSummaryResponse,
} from '../types';

export async function getWatchlistMembership(
  contentType: WatchlistContentType,
  contentId: string,
  signal?: AbortSignal,
): Promise<WatchlistMembershipResponse> {
  return api.get<WatchlistMembershipResponse>(
    buildWatchlistMembershipPath(contentType, contentId),
    { signal },
  );
}

export async function getWatchlists(signal?: AbortSignal): Promise<WatchlistSummaryResponse[]> {
  return api.get<WatchlistSummaryResponse[]>(buildWatchlistsIncludingSharedPath(), { signal });
}

export async function getWatchlistMembers(
  watchlistId: string,
  signal?: AbortSignal,
): Promise<WatchlistMembersResponse> {
  return api.get<WatchlistMembersResponse>(buildWatchlistMembersPath(watchlistId), { signal });
}

export async function inviteWatchlistMember(watchlistId: string, userId: string): Promise<void> {
  await api.post<void>(buildWatchlistMembersPath(watchlistId), { userId });
}

/** Owner removes a member or cancels an invite; passing your own id leaves the list. */
export async function removeWatchlistMember(watchlistId: string, userId: string): Promise<void> {
  await api.delete<void>(buildWatchlistMemberPath(watchlistId, userId));
}

export async function getWatchlistInvitations(signal?: AbortSignal): Promise<WatchlistInvitation[]> {
  return api.get<WatchlistInvitation[]>(buildWatchlistInvitationsPath(), { signal });
}

export async function respondToWatchlistInvitation(
  watchlistId: string,
  action: 'accept' | 'decline',
): Promise<void> {
  await api.post<void>(buildWatchlistInvitationActionPath(watchlistId, action));
}

export async function createWatchlist(
  name: string,
  description?: string | null,
): Promise<WatchlistSummaryResponse> {
  const body: CreateWatchlistRequest =
    description === undefined ? { name } : { name, description };
  return api.post<WatchlistSummaryResponse>(buildWatchlistsPath(), body);
}

export async function getWatchlist(
  watchlistId: string,
  signal?: AbortSignal,
): Promise<WatchlistDetailResponse> {
  return api.get<WatchlistDetailResponse>(buildWatchlistPath(watchlistId), { signal });
}

export async function updateWatchlist(
  watchlistId: string,
  name: string,
  description?: string | null,
): Promise<WatchlistSummaryResponse> {
  const body: UpdateWatchlistRequest =
    description === undefined ? { name } : { name, description };
  return api.patch<WatchlistSummaryResponse>(buildWatchlistPath(watchlistId), body);
}

export async function deleteWatchlist(watchlistId: string): Promise<void> {
  await api.delete<void>(buildWatchlistPath(watchlistId));
}

export async function addMovieToWatchlist(
  watchlistId: string,
  movieId: string,
): Promise<void> {
  await api.post<void>(buildAddMovieToWatchlistPath(watchlistId, movieId));
}

export async function removeMovieFromWatchlist(
  watchlistId: string,
  movieId: string,
): Promise<void> {
  await api.delete<void>(buildRemoveMovieFromWatchlistPath(watchlistId, movieId));
}

export async function addTvToWatchlist(
  watchlistId: string,
  tvShowId: string,
): Promise<void> {
  await api.post<void>(buildAddTvToWatchlistPath(watchlistId, tvShowId));
}

export async function removeTvFromWatchlist(
  watchlistId: string,
  tvShowId: string,
): Promise<void> {
  await api.delete<void>(buildRemoveTvFromWatchlistPath(watchlistId, tvShowId));
}

export async function getWatchlistItems(
  watchlistId: string,
  page = 1,
  pageSize = 20,
  query: WatchlistItemsQueryParams = { mediaType: 'all', sort: 'recentlyAdded' },
  signal?: AbortSignal,
): Promise<WatchlistItemsResponse> {
  return api.get<WatchlistItemsResponse>(
    buildWatchlistItemsPath(
      watchlistId,
      page,
      pageSize,
      toWatchlistItemsMediaTypeQuery(query.mediaType),
      toWatchlistItemsSortQuery(query.sort),
    ),
    { signal },
  );
}
