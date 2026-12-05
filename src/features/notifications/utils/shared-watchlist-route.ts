/**
 * Where a shared-list notification (in-app row or push) should open.
 * Invitations open the invitations screen; everything else with a list opens that list.
 */
export function buildSharedWatchlistRoute(
  notificationType: unknown,
  watchlistId: string | null | undefined,
): string | null {
  if (notificationType === 'WatchlistInvite') {
    return '/(tabs)/(app-shell)/watchlist/invitations';
  }

  const id = watchlistId?.trim();
  return id ? `/(tabs)/(app-shell)/watchlist/${id}` : null;
}
