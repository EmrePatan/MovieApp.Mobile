export type WatchRoomStatus = 'Lobby' | 'Voting' | 'Completed';

export interface WatchRoomCandidate {
  position: number;
  movieId: string;
  title: string;
  year: number | null;
  posterUrl: string | null;
  voteAverage: number;
  overview: string | null;
}

export interface WatchRoomParticipant {
  /** Only sent to the host, who may remove people in the lobby. */
  id: string | null;
  displayName: string;
  isHost: boolean;
  isYou: boolean;
  votedCount: number;
}

export interface WatchRoom {
  status: WatchRoomStatus;
  region: string;
  expiresAtUtc: string;
  participantCount: number;
  isFull: boolean;
  isMember: boolean;
  hostRoomId: string | null;
  hasPlatformFilter: boolean;
  participants: WatchRoomParticipant[];
  candidates: WatchRoomCandidate[];
  myVotes: { position: number; liked: boolean }[];
  matches: number[];
  nearMatches: { position: number; likes: number }[];
  /** Only sent to a signed-in participant. */
  post?: WatchRoomPost | null;
}

export interface WatchRoomPost {
  showMyName: boolean;
  canShare: boolean;
  isShared: boolean;
  /** Empty when the post is deleted or this viewer may not open it. */
  activityId: string | null;
  /** Who else would appear by name if this viewer shared now. */
  namedOthers: string[];
}

export interface WatchRoomCreated {
  roomId: string;
  inviteToken: string;
  inviteUrl: string;
  room: WatchRoom;
}

export interface WatchRoomSummary {
  roomId: string;
  status: WatchRoomStatus;
  createdAtUtc: string;
  expiresAtUtc: string;
  participantCount: number;
}
