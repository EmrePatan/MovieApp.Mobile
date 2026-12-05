import type { TFunction } from 'i18next';
import { isApiError } from '@/api/errors';

function problemCode(error: unknown): string | null {
  if (!isApiError(error) || typeof error.responseBody !== 'object' || error.responseBody === null) {
    return null;
  }

  const code = (error.responseBody as { code?: unknown }).code;
  return typeof code === 'string' ? code : null;
}

/** User-facing text for a failed invite. The server hides blocks behind "not found" on purpose. */
export function sharedWatchlistInviteErrorMessage(error: unknown, t: TFunction): string {
  const code = problemCode(error);
  if (code === 'WatchlistFull') {
    return t('sharedWatchlists.errorFull');
  }

  if (code === 'WatchlistInviteRequiresFollower') {
    return t('sharedWatchlists.errorNotFollower');
  }

  if (isApiError(error) && error.status === 404) {
    return t('sharedWatchlists.errorCannotInvite');
  }

  return t('sharedWatchlists.errorGeneric');
}
