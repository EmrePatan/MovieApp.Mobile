import { useEffect } from 'react';
import { holdStoreReview } from './store-review-requests';

/** Keeps the store rating request back while `active`, for example while a sheet is open. */
export function useHoldStoreReview(active: boolean): void {
  useEffect(() => (active ? holdStoreReview() : undefined), [active]);
}
