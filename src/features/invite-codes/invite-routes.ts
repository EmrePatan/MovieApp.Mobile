import { resolveWatchRoomDeepLinkRouterPath } from '@/auth/watch-room-deep-link';
import type { InviteCodeClaimed } from './api/invite-codes-api';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Where a claimed invite lands: the room, the shared list or the inviter's profile. The target comes from
 * the server but is checked here too, so a malformed value can never become an arbitrary route.
 */
export function buildInviteTargetRoute(claimed: Pick<InviteCodeClaimed, 'kind' | 'target'>): string | null {
  switch (claimed.kind) {
    case 'room':
      return resolveWatchRoomDeepLinkRouterPath(`/watch/${claimed.target}`);
    case 'watchlist':
      return UUID_PATTERN.test(claimed.target) ? `/(tabs)/(app-shell)/watchlist/${claimed.target}` : null;
    case 'profile':
      return UUID_PATTERN.test(claimed.target) ? `/(tabs)/(app-shell)/social-profile/${claimed.target}` : null;
    default:
      return null;
  }
}

/** The join screen of one code. `confirm` makes it ask first (the Play referrer was not typed by the person). */
export function buildJoinRoute(code: string, options?: { confirm?: boolean }): string {
  return options?.confirm ? `/join/${code}?confirm=1` : `/join/${code}`;
}
