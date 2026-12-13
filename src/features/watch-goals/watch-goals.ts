import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/api/client';
import { getInsightsTimeZone } from '@/features/insights/utils/insights-timezone';

/** Mirrors the backend limits (`UserWatchGoal`); the server rejects anything outside them. */
export const MOVIE_TARGET_MIN = 1;
export const MOVIE_TARGET_MAX = 1000;
export const SHOW_TARGET_MIN = 1;
export const SHOW_TARGET_MAX = 200;

export interface WatchGoalTargets {
  movieTarget: number;
  showTarget: number | null;
  updatedAtUtc: string;
}

export interface WatchGoalProgress {
  /** Films dated in the year, including year-only dates. */
  moviesWatched: number;
  /** Twelve entries, January first; year-only dates are in no month. */
  moviesByMonth: number[];
  yearOnlyMovies: number;
  /** Concluded shows whose last episode was watched in the year. */
  showsCompleted: number;
}

export interface WatchGoal {
  year: number;
  goal: WatchGoalTargets | null;
  progress: WatchGoalProgress;
}

export interface WatchGoalInput {
  movieTarget: number;
  showTarget: number | null;
}

export function buildWatchGoalPath(year: number, timeZone?: string): string {
  const base = `/api/watch-goals/${encodeURIComponent(String(year))}`;
  return timeZone ? `${base}?${new URLSearchParams({ timeZone }).toString()}` : base;
}

export function watchGoalQueryKey(year: number, timeZone: string) {
  return ['watch-goal', year, timeZone] as const;
}

export function useWatchGoal(year: number, enabled = true) {
  const timeZone = getInsightsTimeZone();
  return useQuery({
    queryKey: watchGoalQueryKey(year, timeZone),
    queryFn: ({ signal }) => api.get<WatchGoal>(buildWatchGoalPath(year, timeZone), { signal }),
    staleTime: 60_000,
    enabled,
  });
}

/** Saves the goal; the server answers with fresh progress, which replaces the cached entry. */
export function useSaveWatchGoal(year: number) {
  const queryClient = useQueryClient();
  const timeZone = getInsightsTimeZone();
  const key = watchGoalQueryKey(year, timeZone);
  return useMutation({
    mutationFn: (input: WatchGoalInput) =>
      api.put<WatchGoal>(buildWatchGoalPath(year, timeZone), {
        movieTarget: input.movieTarget,
        showTarget: input.showTarget,
      }),
    onSuccess: (saved) => {
      queryClient.setQueryData(key, saved);
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: key });
    },
  });
}

export function useDeleteWatchGoal(year: number) {
  const queryClient = useQueryClient();
  const timeZone = getInsightsTimeZone();
  const key = watchGoalQueryKey(year, timeZone);
  return useMutation({
    mutationFn: () => api.delete<void>(buildWatchGoalPath(year)),
    onSuccess: () => {
      queryClient.setQueryData<WatchGoal>(key, (current) =>
        current ? { ...current, goal: null } : current,
      );
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: key });
    },
  });
}

export function clampTarget(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) {
    return min;
  }

  return Math.min(max, Math.max(min, Math.round(value)));
}
