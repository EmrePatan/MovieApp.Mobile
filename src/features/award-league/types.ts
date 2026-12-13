/** Effective state: an open event whose lock time passed already reads "locked". */
export type AwardEventStatus = 'open' | 'locked' | 'scored';

export type AwardLeaderboardScope = 'global' | 'following';

export interface AwardMyResult {
  score: number;
  correctCount: number;
  pickCount: number;
  rank: number;
  /** Share of players with a lower score, 0-100. */
  percentile: number;
  playerCount: number;
}

export interface AwardEventSummary {
  slug: string;
  name: string;
  status: AwardEventStatus;
  ceremonyAtUtc: string;
  predictionsLockAtUtc: string;
  categoryCount: number;
  myPickCount: number;
  myResult: AwardMyResult | null;
}

export interface AwardNominee {
  id: string;
  displayName: string;
  subtitle: string | null;
  movieId: string | null;
  tvShowId: string | null;
  personId: string | null;
  forWorkMovieId: string | null;
  forWorkTvShowId: string | null;
  posterPath: string | null;
  profilePath: string | null;
  /** Null until the event is scored. */
  isWinner: boolean | null;
  /** Null while picks are open. */
  pickCount: number | null;
}

export interface AwardCategory {
  key: string;
  name: string;
  points: number;
  myNomineeId: string | null;
  totalPicks: number | null;
  nominees: AwardNominee[];
}

export interface AwardEventDetail {
  slug: string;
  name: string;
  status: AwardEventStatus;
  ceremonyAtUtc: string;
  predictionsLockAtUtc: string;
  serverTimeUtc: string;
  categories: AwardCategory[];
  myResult: AwardMyResult | null;
}

export interface AwardLeaderboardUser {
  id: string;
  userName: string;
  displayName: string;
  avatarUrl: string | null;
}

export interface AwardLeaderboardEntry {
  rank: number;
  score: number;
  correctCount: number;
  isMe: boolean;
  /** Null for a private profile the viewer does not follow. */
  user: AwardLeaderboardUser | null;
}

export interface AwardLeaderboard {
  scope: AwardLeaderboardScope;
  status: AwardEventStatus;
  playerCount: number;
  entries: AwardLeaderboardEntry[];
  me: AwardMyResult | null;
}

export type AwardPickOutcome = 'correct' | 'incorrect' | 'noWinner' | 'noPick' | 'pending';
