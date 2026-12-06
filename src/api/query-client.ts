import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';
import { isApiError } from '@/api/errors';
import {
  noteErrorForStoreReview,
  noteQueryErrorForStoreReview,
} from '@/features/store-review/negative-experience';

export const queryClient = new QueryClient({
  // Failed loads the member saw, and failed saves, hold back the store rating request for a few days.
  queryCache: new QueryCache({ onError: noteQueryErrorForStoreReview }),
  mutationCache: new MutationCache({ onError: noteErrorForStoreReview }),
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      gcTime: 5 * 60_000,
      retry: (failureCount, error) => {
        if (isApiError(error)) {
          if (
            error.kind === 'unauthorized' ||
            error.kind === 'forbidden' ||
            error.kind === 'not_found' ||
            error.kind === 'validation' ||
            error.kind === 'conflict' ||
            error.kind === 'cancelled' ||
            error.kind === 'rate_limited'
          ) {
            return false;
          }
        }

        return failureCount < 2;
      },
      refetchOnWindowFocus: false,
    },
    mutations: {
      retry: false,
    },
  },
});
