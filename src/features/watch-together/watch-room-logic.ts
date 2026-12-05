import { isApiError } from '@/api/errors';
import type { WatchRoom, WatchRoomCandidate } from './types';

export const WATCH_ROOM_POLL_MS = 3000;

export type WatchRoomView = 'join' | 'full' | 'closed' | 'lobby' | 'vote' | 'waiting' | 'results';

/** The first film this device has neither voted on nor is currently sending a vote for. */
export function nextCandidate(
  room: WatchRoom,
  pending: ReadonlySet<number>,
): WatchRoomCandidate | null {
  const voted = new Set(room.myVotes.map((vote) => vote.position));
  return (
    room.candidates.find(
      (candidate) => !voted.has(candidate.position) && !pending.has(candidate.position),
    ) ?? null
  );
}

export function resolveWatchRoomView(room: WatchRoom, pending: ReadonlySet<number>): WatchRoomView {
  if (!room.isMember) {
    if (room.status !== 'Lobby') {
      return 'closed';
    }
    return room.isFull ? 'full' : 'join';
  }
  if (room.status === 'Lobby') {
    return 'lobby';
  }
  if (room.status === 'Completed') {
    return 'results';
  }
  return nextCandidate(room, pending) ? 'vote' : 'waiting';
}

export function watchRoomPollInterval(room: WatchRoom | undefined, isActive: boolean): number | false {
  return isActive && room?.status !== 'Completed' ? WATCH_ROOM_POLL_MS : false;
}

const ERROR_CODES = [
  'watch_room_full',
  'watch_room_started',
  'watch_room_needs_participants',
  'watch_room_too_few_candidates',
  'watch_room_changed',
  'watch_room_limit',
  'watch_room_already_shared',
  'watch_room_post_removed',
  'watch_room_no_match',
] as const;

export type WatchRoomErrorKey = (typeof ERROR_CODES)[number] | 'gone' | 'busy' | 'generic';

export function watchRoomErrorKey(error: unknown): WatchRoomErrorKey {
  if (!isApiError(error)) {
    return 'generic';
  }
  if (error.kind === 'not_found') {
    return 'gone';
  }
  if (error.kind === 'rate_limited') {
    return 'busy';
  }
  const code = (error.responseBody as { code?: unknown } | null)?.code;
  return ERROR_CODES.find((known) => known === code) ?? 'generic';
}

/** Sending the same vote again is harmless (the first one stands), so transient failures retry. */
export function shouldRetryVote(failureCount: number, error: unknown): boolean {
  return (
    failureCount < 4 &&
    isApiError(error) &&
    ['network', 'timeout', 'server', 'rate_limited'].includes(error.kind)
  );
}
