const AUTH_ENTRY_SCREENS = new Set([
  'login',
  'register',
  'check-email',
  'forgot-password',
]);

const TOKEN_AUTH_FLOW_SCREENS = new Set(['verify-email', 'reset-password']);

/** Shared list / title surfaces that must stay readable without a session. */
const ANONYMOUS_SHARE_ROUTE_SEGMENTS = new Set([
  'public-watchlist',
  'watch',
  'movie',
  'tv',
  'u',
  // Invite code screens: a guest must be able to read who invited them and to type a code.
  'join',
  'invite-code',
]);

export function isAuthEntryScreen(screen: string | undefined): boolean {
  return screen !== undefined && AUTH_ENTRY_SCREENS.has(screen);
}

export function isTokenAuthFlowScreen(screen: string | undefined): boolean {
  return screen !== undefined && TOKEN_AUTH_FLOW_SCREENS.has(screen);
}

export function isAnonymousShareRoute(segments: readonly string[]): boolean {
  return segments.some((segment) => ANONYMOUS_SHARE_ROUTE_SEGMENTS.has(segment));
}
