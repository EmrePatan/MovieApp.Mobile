import type { PaginationMeta } from '@/models/api/pagination';

export interface CreateWatchlistRequest {
  name: string;
  /** Omitted or null means no description. */
  description?: string | null;
}

export interface UpdateWatchlistRequest {
  name: string;
  /** Omitted or null keeps the description; an empty string clears it. */
  description?: string | null;
}

export interface WatchlistSummaryResponse {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  itemCount: number;
  description?: string | null;
  /** Newest poster paths for the list cover (up to 4). Absent on older API responses. */
  coverPosterPaths?: string[];
  /** 'member' for lists someone else owns and shared with you. Absent on older API responses. */
  role?: WatchlistRole;
  /** People on the list besides the owner. */
  memberCount?: number;
  /** Set on lists shared with you. */
  owner?: WatchlistPerson | null;
}

export type WatchlistRole = 'owner' | 'member';

export interface WatchlistPerson {
  userId: string;
  userName: string;
  displayName: string;
  avatarUrl: string | null;
}

/** Who added an item. Only on lists with more than one person; hidden when you and they have a block. */
export interface WatchlistItemAdder {
  userId: string | null;
  userName: string | null;
  displayName: string | null;
  avatarUrl: string | null;
  isHidden: boolean;
}

export type WatchlistMemberStatus = 'pending' | 'active';

export interface WatchlistMember {
  userId: string | null;
  userName: string | null;
  displayName: string | null;
  avatarUrl: string | null;
  status: WatchlistMemberStatus;
  invitedAtUtc: string;
  joinedAtUtc: string | null;
  isHidden: boolean;
}

export interface WatchlistMembersResponse {
  watchlistId: string;
  viewerRole: WatchlistRole;
  owner: WatchlistPerson;
  members: WatchlistMember[];
  maxPeople: number;
}

export interface WatchlistInvitation {
  watchlistId: string;
  watchlistName: string;
  owner: WatchlistPerson;
  itemCount: number;
  invitedAtUtc: string;
}

export interface WatchlistMovieItemResponse {
  id: string;
  title: string;
  posterPath: string | null;
  releaseDate: string | null;
  voteAverage: number;
  createdAt: string;
  addedBy?: WatchlistItemAdder | null;
}

export interface WatchlistTvShowItemResponse {
  id: string;
  title: string;
  posterPath: string | null;
  firstAirDate: string | null;
  voteAverage: number;
  createdAt: string;
  addedBy?: WatchlistItemAdder | null;
}

export type WatchlistContentType = 'movie' | 'tv';

export interface WatchlistCatalogItemResponse {
  contentType: WatchlistContentType;
  id: string;
  title: string;
  posterPath: string | null;
  releaseDate: string | null;
  firstAirDate: string | null;
  voteAverage: number;
  createdAt: string;
  addedBy?: WatchlistItemAdder | null;
}

export interface WatchlistMembershipResponse {
  watchlistIds: string[];
  isInWatchlist: boolean;
}

export interface WatchlistDetailResponse {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  movies: WatchlistMovieItemResponse[];
  tvShows: WatchlistTvShowItemResponse[];
}

export interface WatchlistItemsResponse extends PaginationMeta {
  items: WatchlistCatalogItemResponse[];
  movies: WatchlistMovieItemResponse[];
  tvShows: WatchlistTvShowItemResponse[];
}

export const DEFAULT_WATCHLIST_PAGE_SIZE = 20;
