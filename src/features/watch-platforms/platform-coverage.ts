import { useQuery } from '@tanstack/react-query';
import { api } from '@/api/client';
import { useAuth } from '@/auth/useAuth';
import type { DiscoveryWatchProvider } from '@/features/discovery/watch-provider-types';

export interface PlatformCoverageProvider {
  providerId: number;
  /** Checked watchlist titles this platform offers by subscription. */
  titleCount: number;
  /** Of those, titles none of the user's other platforms offer. */
  exclusiveTitleCount: number;
}

/**
 * The watchlist measured against the user's platforms, from the server's stored availability
 * snapshots. Counts cover checked titles only; the rest are unknown, not "unavailable".
 */
export interface PlatformCoverage {
  region: string | null;
  totalTitles: number;
  checkedTitles: number;
  onYourPlatformsTitles: number;
  onOtherPlatformsOnlyTitles: number;
  notStreamingTitles: number;
  oldestCheckedAtUtc: string | null;
  newestCheckedAtUtc: string | null;
  isStale: boolean;
  providers: PlatformCoverageProvider[];
}

export const PLATFORM_COVERAGE_QUERY_KEY = ['watch-platforms', 'coverage'] as const;

export function usePlatformCoverage() {
  const { isAuthenticated } = useAuth();
  return useQuery({
    queryKey: PLATFORM_COVERAGE_QUERY_KEY,
    enabled: isAuthenticated,
    queryFn: ({ signal }) => api.get<PlatformCoverage>('/api/watch-platforms/coverage', { signal }),
    staleTime: 60_000,
  });
}

export interface CoverageRow extends PlatformCoverageProvider {
  name: string;
  logoPath: string | null;
}

/** Names and logos come from the region catalog; an unknown id keeps a neutral label. */
export function buildCoverageRows(
  coverage: PlatformCoverage,
  catalog: DiscoveryWatchProvider[],
  unknownName: (providerId: number) => string,
): CoverageRow[] {
  const byId = new Map(catalog.map((provider) => [provider.providerId, provider]));
  return coverage.providers.map((provider) => {
    const known = byId.get(provider.providerId);
    return {
      ...provider,
      name: known?.name ?? unknownName(provider.providerId),
      logoPath: known?.logoPath ?? null,
    };
  });
}

/**
 * Negative when pausing `a` costs fewer watchlist titles than pausing `b`: fewer titles only
 * there first, then fewer titles overall. Shared with the subscription audit.
 */
export function comparePauseCost(
  a: Pick<PlatformCoverageProvider, 'titleCount' | 'exclusiveTitleCount'>,
  b: Pick<PlatformCoverageProvider, 'titleCount' | 'exclusiveTitleCount'>,
): number {
  return a.exclusiveTitleCount - b.exclusiveTitleCount || a.titleCount - b.titleCount;
}

/**
 * The platform whose pause costs the fewest titles: the "you could pause this" line.
 * Needs two platforms or more; with one, pausing it loses everything it carries.
 */
export function pickCheapestPause(rows: CoverageRow[]): CoverageRow | null {
  if (rows.length < 2) {
    return null;
  }
  return rows.reduce((best, row) => (comparePauseCost(row, best) < 0 ? row : best));
}

export type CoverageFreshness =
  | { unit: 'none' }
  | { unit: 'justNow' | 'hours' | 'days'; count: number; stale: boolean };

/** Age of the oldest snapshot used, so the screen never shows old data as current. */
export function describeFreshness(
  coverage: Pick<PlatformCoverage, 'oldestCheckedAtUtc' | 'isStale'>,
  now: Date = new Date(),
): CoverageFreshness {
  if (!coverage.oldestCheckedAtUtc) {
    return { unit: 'none' };
  }
  const checkedAt = Date.parse(coverage.oldestCheckedAtUtc);
  if (Number.isNaN(checkedAt)) {
    return { unit: 'none' };
  }
  const hours = Math.max(0, Math.floor((now.getTime() - checkedAt) / 3_600_000));
  const stale = coverage.isStale;
  if (hours < 1) {
    return { unit: 'justNow', count: 0, stale };
  }
  if (hours < 48) {
    return { unit: 'hours', count: hours, stale };
  }
  return { unit: 'days', count: Math.floor(hours / 24), stale };
}
