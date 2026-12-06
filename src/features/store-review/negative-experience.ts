import { AppState } from 'react-native';
import { isApiError } from '@/api/errors';
import { markStoreReviewNegativeExperience } from './store-review-requests';

/**
 * Errors the member felt: the server failed, the network dropped or a request timed out.
 * Validation, not-found and cancelled requests are normal app flow, not a bad experience.
 */
export function isNegativeExperienceError(error: unknown): boolean {
  if (!isApiError(error)) {
    return false;
  }

  return (
    error.kind === 'server' ||
    error.kind === 'network' ||
    error.kind === 'timeout' ||
    error.kind === 'rate_limited'
  );
}

/** A save or other action the member started failed. */
export function noteErrorForStoreReview(error: unknown): void {
  if (isNegativeExperienceError(error)) {
    markStoreReviewNegativeExperience();
  }
}

/**
 * A load failed. Only a screen that had nothing to show counts: a background refresh that fails
 * leaves the old data in place, and the member never sees it. Loads that fail while the app is in
 * the background do not count either.
 */
export function noteQueryErrorForStoreReview(
  error: unknown,
  query: { state: { data: unknown } },
): void {
  if (query.state.data !== undefined || AppState.currentState !== 'active') {
    return;
  }

  noteErrorForStoreReview(error);
}
