import { useCallback, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getAwardEvent, putAwardPrediction } from '../api/award-league-api';
import { isLockedConflict, withPick } from '../award-league-logic';
import type { AwardEventDetail } from '../types';
import { awardLeagueKeys } from './award-league-query-keys';

interface PickVariables {
  categoryKey: string;
  nomineeId: string;
}

/**
 * One event with my picks. A pick shows at once and is rolled back if the server refuses it.
 * Picks of one event go out one after another, so two quick taps can never land in the wrong order.
 */
export function useAwardEvent(slug: string, enabled: boolean) {
  const queryClient = useQueryClient();
  const key = awardLeagueKeys.event(slug);
  const [pickError, setPickError] = useState<unknown>(null);

  const query = useQuery({
    queryKey: key,
    queryFn: ({ signal }) => getAwardEvent(slug, signal),
    enabled: enabled && slug.length > 0,
    staleTime: 30_000,
  });

  const mutation = useMutation({
    scope: { id: `award-pick:${slug}` },
    mutationFn: ({ categoryKey, nomineeId }: PickVariables) => putAwardPrediction(slug, categoryKey, nomineeId),
    onMutate: async ({ categoryKey, nomineeId }) => {
      setPickError(null);
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<AwardEventDetail>(key);
      if (previous) {
        queryClient.setQueryData<AwardEventDetail>(key, withPick(previous, categoryKey, nomineeId));
      }

      return { previous };
    },
    onError: (error, _variables, context) => {
      setPickError(error);
      if (context?.previous) {
        queryClient.setQueryData(key, context.previous);
      }

      // Locked on the server: reload so the screen shows the closed ballot.
      if (isLockedConflict(error)) {
        void queryClient.invalidateQueries({ queryKey: key });
      }
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: awardLeagueKeys.events() });
      // A pick can complete a ballot, which is an achievement.
      void queryClient.invalidateQueries({ queryKey: ['insights'] });
    },
  });

  const pick = useCallback(
    (categoryKey: string, nomineeId: string) => mutation.mutate({ categoryKey, nomineeId }),
    [mutation],
  );

  return {
    detail: query.data ?? null,
    isLoading: query.isLoading,
    loadError: query.error,
    isRefetching: query.isRefetching,
    reload: query.refetch,
    pick,
    pickError,
    clearPickError: () => setPickError(null),
  };
}
