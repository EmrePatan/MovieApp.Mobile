import { api } from '@/api/client';
import type { DailyGuessSearchItem, DailyGuessState } from '../types';

const BASE_PATH = '/api/public/daily-guess';
const PLAYER_HEADER = 'X-Daily-Player';

/** None of these calls carry a session: the daily puzzle is open to everyone. */
function options(playerKey: string, signal?: AbortSignal) {
  return { authenticated: false, headers: { [PLAYER_HEADER]: playerKey }, signal };
}

export function getDailyGuess(date: string, playerKey: string, signal?: AbortSignal) {
  return api.get<DailyGuessState>(`${BASE_PATH}?date=${encodeURIComponent(date)}`, options(playerKey, signal));
}

export function submitDailyGuess(date: string, movieId: string, playerKey: string) {
  return api.post<DailyGuessState>(`${BASE_PATH}/guess`, { date, movieId }, options(playerKey));
}

export function skipDailyGuess(date: string, playerKey: string) {
  return api.post<DailyGuessState>(`${BASE_PATH}/skip`, { date }, options(playerKey));
}

export async function searchDailyGuessFilms(
  query: string,
  playerKey: string,
  signal?: AbortSignal,
): Promise<DailyGuessSearchItem[]> {
  const response = await api.get<{ items: DailyGuessSearchItem[] }>(
    `${BASE_PATH}/search?q=${encodeURIComponent(query)}`,
    options(playerKey, signal),
  );
  return response.items ?? [];
}
