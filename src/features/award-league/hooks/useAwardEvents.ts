import { useQuery } from '@tanstack/react-query';
import { listAwardEvents } from '../api/award-league-api';
import { awardLeagueKeys } from './award-league-query-keys';

export function useAwardEvents(enabled: boolean) {
  return useQuery({
    queryKey: awardLeagueKeys.events(),
    queryFn: ({ signal }) => listAwardEvents(signal),
    enabled,
    staleTime: 60_000,
  });
}
