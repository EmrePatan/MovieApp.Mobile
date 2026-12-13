import type { AwardLeaderboardScope } from '../types';

export const awardLeagueKeys = {
  all: ['award-league'] as const,
  events: () => ['award-league', 'events'] as const,
  event: (slug: string) => ['award-league', 'event', slug] as const,
  leaderboard: (slug: string, scope: AwardLeaderboardScope) => ['award-league', 'leaderboard', slug, scope] as const,
};
