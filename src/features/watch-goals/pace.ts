export type GoalPaceStatus =
  | 'notStarted' // the year has not begun yet
  | 'done' // target reached
  | 'ahead'
  | 'onTrack'
  | 'behind'
  | 'missed'; // the year is over and the target was not reached

export interface GoalPace {
  status: GoalPaceStatus;
  /** Where an even pace would be today (whole titles, rounded down). */
  expected: number;
  /** watched - expected; positive means ahead. */
  difference: number;
  remaining: number;
  /** Titles per week still needed for an even pace, one decimal, rounded up. 0 when nothing is left. */
  perWeekNeeded: number;
  /** 0..1, capped. */
  fraction: number;
}

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Even-pace progress for a calendar year in the device's local time,
 * the same time zone the app sends to the server for counting.
 */
export function computeGoalPace(target: number, watched: number, year: number, now: Date): GoalPace {
  const safeTarget = Math.max(1, Math.round(target));
  const safeWatched = Math.max(0, Math.round(watched));
  const start = new Date(year, 0, 1).getTime();
  const end = new Date(year + 1, 0, 1).getTime();
  const nowMs = now.getTime();
  const remaining = Math.max(0, safeTarget - safeWatched);
  const fraction = Math.min(1, safeWatched / safeTarget);

  if (safeWatched >= safeTarget) {
    return { status: 'done', expected: Math.min(safeTarget, expectedAt(safeTarget, start, end, nowMs)), difference: 0, remaining: 0, perWeekNeeded: 0, fraction };
  }

  if (nowMs < start) {
    return {
      status: 'notStarted',
      expected: 0,
      difference: safeWatched,
      remaining,
      perWeekNeeded: perWeek(remaining, end - start),
      fraction,
    };
  }

  if (nowMs >= end) {
    return { status: 'missed', expected: safeTarget, difference: safeWatched - safeTarget, remaining, perWeekNeeded: 0, fraction };
  }

  const expected = expectedAt(safeTarget, start, end, nowMs);
  const difference = safeWatched - expected;
  const status: GoalPaceStatus = difference > 0 ? 'ahead' : difference < 0 ? 'behind' : 'onTrack';
  return { status, expected, difference, remaining, perWeekNeeded: perWeek(remaining, end - nowMs), fraction };
}

function expectedAt(target: number, start: number, end: number, nowMs: number): number {
  const elapsed = Math.min(1, Math.max(0, (nowMs - start) / (end - start)));
  return Math.floor(target * elapsed);
}

function perWeek(remaining: number, msLeft: number): number {
  if (remaining <= 0) {
    return 0;
  }

  // Less than a week left: everything remaining is needed "this week".
  const weeks = Math.max(1, msLeft / WEEK_MS);
  return Math.ceil((remaining / weeks) * 10) / 10;
}
