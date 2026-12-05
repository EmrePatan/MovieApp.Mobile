import type { DailyGuessState, DailyGuessStats, DailyGuessEntryResult } from './types';

export const DAILY_GUESS_EMPTY_STATS: DailyGuessStats = {
  played: 0,
  wins: 0,
  streak: 0,
  best: 0,
  last: '',
  lastWin: '',
};

const SQUARES: Record<DailyGuessEntryResult | 'unused', string> = {
  wrong: '🟥',
  skipped: '⬜',
  correct: '🟩',
  unused: '⬛',
};

function pad(value: number): string {
  return value < 10 ? `0${value}` : String(value);
}

/**
 * The player's own calendar day names the puzzle (yyyy-MM-dd). The server accepts any label that is "today"
 * somewhere on Earth, so every time zone plays its own day.
 */
export function toDateLabel(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function previousDateLabel(label: string): string {
  const [year, month, day] = label.split('-').map(Number);
  return toDateLabel(new Date(year, month - 1, day - 1));
}

/** Seconds until the device's next local midnight, when a new puzzle opens. */
export function secondsUntilLocalMidnight(now: Date): number {
  const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0);
  return Math.max(0, Math.round((midnight.getTime() - now.getTime()) / 1000));
}

export function formatCountdown(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
}

/**
 * Colours only: it says how the game went, never which film it was.
 * Wrong guesses are red, skipped slots white, the right guess green, unused slots black.
 */
export function buildShareText(
  state: DailyGuessState,
  parts: { headline: string; challenge?: string; url: string },
): string {
  let squares = '';
  for (let index = 0; index < state.maxGuesses; index += 1) {
    const entry = state.guesses[index];
    squares += entry ? SQUARES[entry.result] : SQUARES.unused;
  }

  return [parts.headline, squares, parts.challenge, parts.url].filter(Boolean).join('\n');
}

/** The number of guesses it took, or X when the film was not found. */
export function getShareScore(state: DailyGuessState): string {
  return state.status === 'won' ? String(state.guesses.length) : 'X';
}

/** Counts a finished day once and keeps a streak only across consecutive wins. */
export function recordFinishedDay(stats: DailyGuessStats, state: DailyGuessState): DailyGuessStats {
  if (state.status === 'inProgress' || stats.last === state.date) {
    return stats;
  }

  if (state.status === 'won') {
    const streak = stats.lastWin === previousDateLabel(state.date) ? stats.streak + 1 : 1;
    return {
      played: stats.played + 1,
      wins: stats.wins + 1,
      streak,
      best: Math.max(stats.best, streak),
      last: state.date,
      lastWin: state.date,
    };
  }

  return { ...stats, played: stats.played + 1, streak: 0, last: state.date };
}

export function parseStoredStats(raw: string | null): DailyGuessStats {
  if (!raw) {
    return DAILY_GUESS_EMPTY_STATS;
  }

  try {
    const parsed = JSON.parse(raw) as Partial<DailyGuessStats>;
    const num = (value: unknown) =>
      typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : 0;
    const str = (value: unknown) => (typeof value === 'string' ? value : '');
    return {
      played: num(parsed.played),
      wins: num(parsed.wins),
      streak: num(parsed.streak),
      best: num(parsed.best),
      last: str(parsed.last),
      lastWin: str(parsed.lastWin),
    };
  } catch {
    return DAILY_GUESS_EMPTY_STATS;
  }
}

const PLAYER_KEY_PATTERN = /^[A-Za-z0-9_-]{16,64}$/;
const KEY_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-';

export function isValidPlayerKey(value: string | null | undefined): value is string {
  return typeof value === 'string' && PLAYER_KEY_PATTERN.test(value);
}

/** A 32-character URL-safe key. It identifies a device's progress only; it grants nothing else. */
export function createPlayerKey(random: () => number = Math.random): string {
  let key = '';
  for (let index = 0; index < 32; index += 1) {
    key += KEY_ALPHABET[Math.floor(random() * KEY_ALPHABET.length)];
  }

  return key;
}
