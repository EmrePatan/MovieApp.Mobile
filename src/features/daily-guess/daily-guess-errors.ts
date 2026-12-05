import type { TFunction } from 'i18next';
import { isApiError } from '@/api/errors';

function problemCode(error: { responseBody: unknown | null }): string | null {
  const body = error.responseBody;
  if (typeof body === 'object' && body !== null && 'code' in body) {
    const code = (body as { code?: unknown }).code;
    return typeof code === 'string' ? code : null;
  }

  return null;
}

/** Turns a failed daily-puzzle call into a sentence the player can act on. */
export function describeDailyGuessError(error: unknown, t: TFunction): string {
  if (!isApiError(error)) {
    return t('dailyGuess.errorGeneric');
  }

  switch (problemCode(error)) {
    case 'DAILY_GUESS_DUPLICATE_GUESS':
      return t('dailyGuess.errorDuplicate');
    case 'DAILY_GUESS_DATE_NOT_PLAYABLE':
      return t('dailyGuess.errorClock');
    case 'DAILY_GUESS_PUZZLE_UNAVAILABLE':
      return t('dailyGuess.errorUnavailable');
    default:
      break;
  }

  if (error.kind === 'rate_limited') {
    return t('dailyGuess.errorBusy');
  }

  if (error.kind === 'network' || error.kind === 'timeout') {
    return error.userMessage;
  }

  return t('dailyGuess.errorGeneric');
}
