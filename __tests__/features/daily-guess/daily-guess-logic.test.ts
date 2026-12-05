import {
  DAILY_GUESS_EMPTY_STATS,
  buildShareText,
  createPlayerKey,
  formatCountdown,
  getShareScore,
  isValidPlayerKey,
  parseStoredStats,
  previousDateLabel,
  recordFinishedDay,
  secondsUntilLocalMidnight,
  toDateLabel,
} from '@/features/daily-guess/daily-guess-logic';
import type { DailyGuessEntry, DailyGuessState } from '@/features/daily-guess/types';

function entry(result: DailyGuessEntry['result']): DailyGuessEntry {
  return { result, movieId: result === 'skipped' ? null : 'id', title: 'Secret Title', year: 1999 };
}

function makeState(overrides: Partial<DailyGuessState>): DailyGuessState {
  return {
    date: '2026-12-02',
    number: 2,
    maxGuesses: 6,
    status: 'inProgress',
    guesses: [],
    clues: [],
    answer: null,
    ...overrides,
  };
}

describe('daily guess dates', () => {
  it('names the day by the local calendar date', () => {
    expect(toDateLabel(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
    expect(toDateLabel(new Date(2026, 11, 2, 0, 0))).toBe('2026-12-02');
  });

  it('finds the previous day across month and year boundaries', () => {
    expect(previousDateLabel('2026-12-02')).toBe('2026-12-01');
    expect(previousDateLabel('2026-03-01')).toBe('2026-02-28');
    expect(previousDateLabel('2027-01-01')).toBe('2026-12-31');
  });

  it('counts down to the next local midnight', () => {
    expect(secondsUntilLocalMidnight(new Date(2026, 11, 2, 23, 59, 30))).toBe(30);
    expect(secondsUntilLocalMidnight(new Date(2026, 11, 2, 0, 0, 0))).toBe(86400);
    expect(formatCountdown(3661)).toBe('01:01:01');
    expect(formatCountdown(0)).toBe('00:00:00');
  });
});

describe('daily guess share text', () => {
  const parts = { headline: 'Movie Cave Daily #2 3/6', url: 'https://moviecaveapp.com/daily' };

  it('shows colours for each slot and black for unused ones', () => {
    const text = buildShareText(
      makeState({ status: 'won', guesses: [entry('wrong'), entry('skipped'), entry('correct')] }),
      parts,
    );

    expect(text).toBe('Movie Cave Daily #2 3/6\n🟥⬜🟩⬛⬛⬛\nhttps://moviecaveapp.com/daily');
  });

  it('adds the challenge line between the squares and the link', () => {
    const text = buildShareText(
      makeState({ status: 'won', guesses: [entry('wrong'), entry('correct')] }),
      { ...parts, challenge: 'Can you do it in fewer guesses?' },
    );

    expect(text).toBe(
      'Movie Cave Daily #2 3/6\n🟥🟩⬛⬛⬛⬛\nCan you do it in fewer guesses?\nhttps://moviecaveapp.com/daily',
    );
  });

  it('never contains the film, only colours', () => {
    const text = buildShareText(
      makeState({ status: 'lost', guesses: Array.from({ length: 6 }, () => entry('wrong')) }),
      { headline: 'Movie Cave Daily #2 X/6', url: parts.url },
    );

    expect(text).not.toContain('Secret Title');
    expect(text).not.toContain('1999');
    expect(text).toContain('🟥🟥🟥🟥🟥🟥');
  });

  it('scores a win by guess count and a loss as X', () => {
    expect(getShareScore(makeState({ status: 'won', guesses: [entry('wrong'), entry('correct')] }))).toBe('2');
    expect(getShareScore(makeState({ status: 'lost', guesses: [entry('wrong')] }))).toBe('X');
  });
});

describe('daily guess stats', () => {
  it('ignores a game still in progress', () => {
    expect(recordFinishedDay(DAILY_GUESS_EMPTY_STATS, makeState({}))).toBe(DAILY_GUESS_EMPTY_STATS);
  });

  it('counts a finished day only once', () => {
    const won = makeState({ status: 'won', guesses: [entry('correct')] });
    const once = recordFinishedDay(DAILY_GUESS_EMPTY_STATS, won);
    const twice = recordFinishedDay(once, won);

    expect(once).toMatchObject({ played: 1, wins: 1, streak: 1, best: 1, last: '2026-12-02' });
    expect(twice).toBe(once);
  });

  it('extends the streak only across consecutive days and resets it on a loss', () => {
    const day = (date: string, status: 'won' | 'lost') => makeState({ date, status, guesses: [entry('correct')] });
    let stats = recordFinishedDay(DAILY_GUESS_EMPTY_STATS, day('2026-12-01', 'won'));
    stats = recordFinishedDay(stats, day('2026-12-02', 'won'));
    expect(stats.streak).toBe(2);

    stats = recordFinishedDay(stats, day('2026-12-04', 'won'));
    expect(stats.streak).toBe(1);
    expect(stats.best).toBe(2);

    stats = recordFinishedDay(stats, day('2026-12-05', 'lost'));
    expect(stats).toMatchObject({ played: 4, wins: 3, streak: 0, best: 2 });
  });

  it('survives broken stored data', () => {
    expect(parseStoredStats(null)).toBe(DAILY_GUESS_EMPTY_STATS);
    expect(parseStoredStats('not json')).toBe(DAILY_GUESS_EMPTY_STATS);
    expect(parseStoredStats('{"played":"x","wins":-4,"streak":2}')).toMatchObject({
      played: 0,
      wins: 0,
      streak: 2,
    });
  });
});

describe('daily guess player key', () => {
  it('makes keys the server accepts', () => {
    const key = createPlayerKey();

    expect(key).toHaveLength(32);
    expect(isValidPlayerKey(key)).toBe(true);
    expect(createPlayerKey()).not.toBe(key);
  });

  it('rejects keys the server would refuse', () => {
    expect(isValidPlayerKey('short')).toBe(false);
    expect(isValidPlayerKey('has spaces in it 123456')).toBe(false);
    expect(isValidPlayerKey(null)).toBe(false);
    expect(isValidPlayerKey('a'.repeat(65))).toBe(false);
  });
});
