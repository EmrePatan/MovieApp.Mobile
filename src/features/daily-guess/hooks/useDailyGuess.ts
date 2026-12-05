import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  getDailyGuess,
  searchDailyGuessFilms,
  skipDailyGuess,
  submitDailyGuess,
} from '../api/daily-guess-api';
import { useDailyGuessAccountLink } from './useDailyGuessAccountLink';
import { recordFinishedDay, toDateLabel, DAILY_GUESS_EMPTY_STATS } from '../daily-guess-logic';
import {
  getOrCreatePlayerKey,
  loadDailyGuessStats,
  saveDailyGuessStats,
} from '../daily-guess-storage';
import type { DailyGuessState, DailyGuessStats } from '../types';

const queryKey = (date: string) => ['daily-guess', 'state', date] as const;

/** Today's puzzle for this device: loading, guessing, skipping, and the stats kept on the device. */
export function useDailyGuess() {
  const queryClient = useQueryClient();
  const [date, setDate] = useState(() => toDateLabel(new Date()));
  const [stats, setStats] = useState<DailyGuessStats>(DAILY_GUESS_EMPTY_STATS);
  const countedDayRef = useRef<string | null>(null);

  // A phone left asleep across midnight must move on to the new day when it wakes.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (next) => {
      if (next === 'active') {
        setDate((current) => {
          const today = toDateLabel(new Date());
          return today === current ? current : today;
        });
      }
    });

    return () => subscription.remove();
  }, []);

  const stateQuery = useQuery({
    queryKey: queryKey(date),
    queryFn: async ({ signal }) => getDailyGuess(date, await getOrCreatePlayerKey(), signal),
    retry: false,
    staleTime: 0,
  });

  const state = stateQuery.data ?? null;

  useDailyGuessAccountLink(state && state.status !== 'inProgress' ? state.date : null);

  useEffect(() => {
    if (!state || state.status === 'inProgress' || countedDayRef.current === state.date) {
      return;
    }

    countedDayRef.current = state.date;
    void (async () => {
      const next = recordFinishedDay(await loadDailyGuessStats(), state);
      await saveDailyGuessStats(next);
      setStats(next);
    })();
  }, [state]);

  useEffect(() => {
    void loadDailyGuessStats().then(setStats);
  }, []);

  const store = useCallback(
    (next: DailyGuessState) => queryClient.setQueryData(queryKey(date), next),
    [date, queryClient],
  );

  const guessMutation = useMutation({
    mutationFn: async (movieId: string) =>
      submitDailyGuess(date, movieId, await getOrCreatePlayerKey()),
    onSuccess: store,
  });

  const skipMutation = useMutation({
    mutationFn: async () => skipDailyGuess(date, await getOrCreatePlayerKey()),
    onSuccess: store,
  });

  return {
    date,
    state,
    stats,
    isLoading: stateQuery.isLoading,
    loadError: stateQuery.error,
    reload: () => void stateQuery.refetch(),
    /** Moves to the device's current calendar day, for when midnight passes with the screen open. */
    refreshDate: () => setDate(toDateLabel(new Date())),
    submitGuess: guessMutation.mutate,
    skip: skipMutation.mutate,
    isSubmitting: guessMutation.isPending || skipMutation.isPending,
    actionError: guessMutation.error ?? skipMutation.error,
    clearActionError: () => {
      guessMutation.reset();
      skipMutation.reset();
    },
  };
}

/** Suggestions for the guess box. Waits for the player to pause typing before asking the server. */
export function useDailyGuessSearch(text: string) {
  const [debounced, setDebounced] = useState('');

  useEffect(() => {
    const trimmed = text.trim();
    const handle = setTimeout(() => setDebounced(trimmed.length >= 2 ? trimmed : ''), 250);
    return () => clearTimeout(handle);
  }, [text]);

  return useQuery({
    queryKey: ['daily-guess', 'search', debounced],
    queryFn: async ({ signal }) =>
      searchDailyGuessFilms(debounced, await getOrCreatePlayerKey(), signal),
    enabled: debounced.length >= 2,
    staleTime: 5 * 60 * 1000,
    retry: false,
  });
}
