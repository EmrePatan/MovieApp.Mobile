/** Library shelves a member can show on their public web profile (moviecaveapp.com/u/handle). */
export type PublicProfileShelf = 'liked' | 'watched' | 'watchlist' | 'watching';

export const PUBLIC_PROFILE_SHELVES: readonly PublicProfileShelf[] = [
  'liked',
  'watched',
  'watchlist',
  'watching',
];

export interface PublicProfileSettings {
  enabled: boolean;
  handle: string | null;
  shelves: PublicProfileShelf[];
  /** True while the account is private; a private account can never have a public web profile. */
  accountIsPrivate: boolean;
}

export interface UpdatePublicProfileSettingsRequest {
  enabled: boolean;
  handle: string | null;
  shelves: PublicProfileShelf[];
}

export interface PublicProfileResolveResponse {
  userId: string;
}
