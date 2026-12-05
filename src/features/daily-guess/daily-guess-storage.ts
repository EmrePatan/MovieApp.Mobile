import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  DAILY_GUESS_EMPTY_STATS,
  createPlayerKey,
  isValidPlayerKey,
  parseStoredStats,
} from './daily-guess-logic';
import type { DailyGuessStats } from './types';

const PLAYER_KEY_STORAGE_KEY = 'movieapp.daily-guess.player';
const STATS_STORAGE_KEY = 'movieapp.daily-guess.stats';

let memoryPlayerKey: string | null = null;

/**
 * The key that ties a device to its progress. It is made once and kept; if storage fails the game still
 * runs, it just cannot remember the player after a restart.
 */
export async function getOrCreatePlayerKey(): Promise<string> {
  if (memoryPlayerKey) {
    return memoryPlayerKey;
  }

  try {
    const stored = await AsyncStorage.getItem(PLAYER_KEY_STORAGE_KEY);
    if (isValidPlayerKey(stored)) {
      memoryPlayerKey = stored;
      return stored;
    }
  } catch {
    // Fall through to a fresh key.
  }

  const created = createPlayerKey();
  memoryPlayerKey = created;
  try {
    await AsyncStorage.setItem(PLAYER_KEY_STORAGE_KEY, created);
  } catch {
    // Kept in memory for this session.
  }

  return created;
}

export async function loadDailyGuessStats(): Promise<DailyGuessStats> {
  try {
    return parseStoredStats(await AsyncStorage.getItem(STATS_STORAGE_KEY));
  } catch {
    return DAILY_GUESS_EMPTY_STATS;
  }
}

export async function saveDailyGuessStats(stats: DailyGuessStats): Promise<void> {
  try {
    await AsyncStorage.setItem(STATS_STORAGE_KEY, JSON.stringify(stats));
  } catch {
    // Stats are a convenience; losing them must not break the game.
  }
}

export function resetDailyGuessStorageForTests(): void {
  memoryPlayerKey = null;
}
