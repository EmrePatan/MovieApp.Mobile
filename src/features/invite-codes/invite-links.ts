import { getAppWebBaseUrl } from '@/config/app-web-url';
import { resolveWatchRoomDeepLinkRouterPath } from '@/auth/watch-room-deep-link';
import { formatInviteCode, type InviteKind } from './invite-code';

/** The personal landing page of a code, for example https://moviecaveapp.com/join/ABCD2345. */
export function buildInviteLandingUrl(code: string): string {
  return `${getAppWebBaseUrl()}/join/${encodeURIComponent(code)}`;
}

/** The room link keeps working for guests in the browser; the code rides along as `?c=`. */
export function buildRoomInviteUrl(roomUrl: string, code: string): string {
  const separator = roomUrl.includes('?') ? '&' : '?';
  return `${roomUrl}${separator}c=${encodeURIComponent(code)}`;
}

/** The room token inside a room invite URL, or null when it is not one. */
export function roomTokenFromInviteUrl(roomUrl: string): string | null {
  const path = resolveWatchRoomDeepLinkRouterPath(roomUrl);
  return path ? path.replace('/watch/', '') : null;
}

/** Message text and link of one invite. `link` is what the share sheet carries. */
export function buildInviteShare(
  kind: InviteKind,
  code: string,
  roomUrl?: string | null,
): { link: string; codeText: string } {
  const link = kind === 'room' && roomUrl ? buildRoomInviteUrl(roomUrl, code) : buildInviteLandingUrl(code);
  return { link, codeText: formatInviteCode(code) };
}
