export const SHARE_INTAKE_ROUTE = '/share-intake';

let pendingShareIntake = false;

/**
 * expo-sharing opens the app with a URL whose host is `expo-sharing`. The payload itself stays in
 * native storage until cleared, so only the fact that a share arrived needs to survive a login.
 */
export function isIncomingShareUrl(pathOrUrl: string): boolean {
  try {
    return new URL(pathOrUrl).hostname === 'expo-sharing';
  } catch {
    return false;
  }
}

export function resolveShareIntakeRouterPath(pathOrUrl: string): string | null {
  return isIncomingShareUrl(pathOrUrl) ? SHARE_INTAKE_ROUTE : null;
}

export function markShareIntakePending(): void {
  pendingShareIntake = true;
}

export function consumeShareIntakePending(): boolean {
  const pending = pendingShareIntake;
  pendingShareIntake = false;
  return pending;
}

export function resetShareIntakePendingForTests(): void {
  pendingShareIntake = false;
}
