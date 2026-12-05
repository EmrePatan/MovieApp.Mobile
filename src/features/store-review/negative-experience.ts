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

export function noteErrorForStoreReview(error: unknown): void {
  if (isNegativeExperienceError(error)) {
    markStoreReviewNegativeExperience();
  }
}
