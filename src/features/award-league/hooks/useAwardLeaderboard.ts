import { useQuery } from '@tanstack/react-query';
import { getAwardLeaderboard } from '../api/award-league-api';
import type { AwardLeaderboardScope } from '../types';
import { awardLeagueKeys } from './award-league-query-keys';

export function useAwardLeaderboard(slug: string, scope: AwardLeaderboardScope, enabled: boolean) {
  return useQuery({
    queryKey: awardLeagueKeys.leaderboard(slug, scope),
    queryFn: ({ signal }) => getAwardLeaderboard(slug, scope, signal),
    enabled: enabled && slug.length > 0,
    staleTime: 60_000,
  });
}
