import { useQuery } from '@tanstack/react-query';
import { api } from '@/api/client';
import { useAuth } from '@/auth/useAuth';
import type { DiscoveryWatchProvider } from '@/features/discovery/watch-provider-types';
import { getProfileStatisticsTimeZone } from '@/features/profile/utils/profile-timezone';
import { comparePauseCost } from '@/features/watch-platforms/platform-coverage';

export interface SubscriptionAuditLeavingTitle {
  mediaType: 'movie' | 'tv';
  id: string;
  title: string;
  posterPath: string | null;
  leavesAtUtc: string;
}

export interface SubscriptionAuditProvider {
  providerId: number;
  /**
   * Titles watched in the window that this platform offers now. Watch history has no platform,
   * so this never means the user watched them there.
   */
  recentWatchedCount: number;
  watchlistTitleCount: number;
  exclusiveTitleCount: number;
  /** Zero when the region has no leaving data; check `hasLeavingData` first. */
  leavingSoonCount: number;
  leavingSoon: SubscriptionAuditLeavingTitle[];
}

/** Each saved platform measured by recent watching, the watchlist and leaving titles. No prices. */
export interface SubscriptionAudit {
  region: string | null;
  timeZone: string;
  windowDays: number;
  recentWatchedTitles: number;
  recentCheckedTitles: number;
  watchlistTitles: number;
  watchlistCheckedTitles: number;
  oldestCheckedAtUtc: string | null;
  newestCheckedAtUtc: string | null;
  isStale: boolean;
  hasLeavingData: boolean;
  leavingCheckedAtUtc: string | null;
  providers: SubscriptionAuditProvider[];
}

export const SUBSCRIPTION_AUDIT_QUERY_KEY = ['watch-platforms', 'audit'] as const;

export function useSubscriptionAudit() {
  const { isAuthenticated } = useAuth();
  const timeZone = getProfileStatisticsTimeZone();
  return useQuery({
    queryKey: [...SUBSCRIPTION_AUDIT_QUERY_KEY, timeZone],
    enabled: isAuthenticated,
    queryFn: ({ signal }) =>
      api.get<SubscriptionAudit>(
        `/api/watch-platforms/audit?timeZone=${encodeURIComponent(timeZone)}`,
        { signal },
      ),
    staleTime: 60_000,
  });
}

/**
 * - keep: watched lately on it, or it carries enough of the list only it has.
 * - useBeforePause: otherwise a pause candidate, but list titles leave it soon.
 * - pauseCandidate: nothing watched lately is on it and pausing it loses little of the list.
 * - unclear: not enough checked data to say anything.
 */
export type AuditVerdict = 'keep' | 'useBeforePause' | 'pauseCandidate' | 'unclear';

/** At this many list titles only on one platform, it is worth keeping on that alone. */
export const KEEP_EXCLUSIVE_TITLES = 3;

export interface AuditRow extends SubscriptionAuditProvider {
  name: string;
  logoPath: string | null;
  /** Same as `watchlistTitleCount`; named for the shared pause-cost order. */
  titleCount: number;
  verdict: AuditVerdict;
}

export function auditVerdict(
  provider: SubscriptionAuditProvider,
  audit: Pick<
    SubscriptionAudit,
    'region' | 'recentWatchedTitles' | 'recentCheckedTitles' | 'watchlistCheckedTitles'
  >,
): AuditVerdict {
  if (!audit.region || (audit.recentCheckedTitles === 0 && audit.watchlistCheckedTitles === 0)) {
    return 'unclear';
  }
  if (
    provider.recentWatchedCount > 0 ||
    provider.exclusiveTitleCount >= KEEP_EXCLUSIVE_TITLES
  ) {
    return 'keep';
  }
  // Watched lately, but none of it checked yet: a zero here would be a guess.
  if (audit.recentWatchedTitles > 0 && audit.recentCheckedTitles === 0) {
    return 'unclear';
  }
  return provider.leavingSoonCount > 0 ? 'useBeforePause' : 'pauseCandidate';
}

/** Names and logos come from the region catalog; an unknown id keeps a neutral label. */
export function buildAuditRows(
  audit: SubscriptionAudit,
  catalog: DiscoveryWatchProvider[],
  unknownName: (providerId: number) => string,
): AuditRow[] {
  const byId = new Map(catalog.map((provider) => [provider.providerId, provider]));
  return audit.providers.map((provider) => {
    const known = byId.get(provider.providerId);
    return {
      ...provider,
      name: known?.name ?? unknownName(provider.providerId),
      logoPath: known?.logoPath ?? null,
      titleCount: provider.watchlistTitleCount,
      verdict: auditVerdict(provider, audit),
    };
  });
}

/**
 * The platform to name in the headline: a pause candidate, the one whose pause costs the fewest
 * list titles, in the same order as the coverage screen's pause line.
 */
export function pickPauseSuggestion(rows: AuditRow[]): AuditRow | null {
  const candidates = rows.filter((row) => row.verdict === 'pauseCandidate');
  if (candidates.length === 0) {
    return null;
  }
  return candidates.reduce((best, row) => (comparePauseCost(row, best) < 0 ? row : best));
}
