import { computeGoalPace } from '@/features/watch-goals/pace';
import { homeGoalPromptYear, selectableGoalYears, shouldOfferNextYearGoal } from '@/features/watch-goals/goal-season';
import { buildWatchGoalPath, clampTarget } from '@/features/watch-goals/watch-goals';

// Local-time dates, like the device clock the app uses.
const midYear = new Date(2027, 6, 2, 12); // ~half of 2027 has passed

describe('computeGoalPace', () => {
  it('is ahead or behind by the difference from an even pace', () => {
    const half = computeGoalPace(100, 50, 2027, midYear).expected;
    expect(half).toBeGreaterThanOrEqual(49);
    expect(half).toBeLessThanOrEqual(50);

    const ahead = computeGoalPace(100, half + 3, 2027, midYear);
    expect(ahead.status).toBe('ahead');
    expect(ahead.difference).toBe(3);

    const behind = computeGoalPace(100, half - 10, 2027, midYear);
    expect(behind.status).toBe('behind');
    expect(behind.difference).toBe(-10);
    expect(behind.remaining).toBe(100 - (half - 10));
    expect(behind.perWeekNeeded).toBeGreaterThan(2);

    expect(computeGoalPace(100, half, 2027, midYear).status).toBe('onTrack');
  });

  it('is done once the target is reached, whatever the date', () => {
    const done = computeGoalPace(10, 12, 2027, new Date(2027, 1, 1));
    expect(done.status).toBe('done');
    expect(done.remaining).toBe(0);
    expect(done.perWeekNeeded).toBe(0);
    expect(done.fraction).toBe(1);
  });

  it('has not started before January 1 and spreads the whole target over the year', () => {
    const pace = computeGoalPace(52, 0, 2027, new Date(2026, 11, 20));
    expect(pace.status).toBe('notStarted');
    expect(pace.expected).toBe(0);
    expect(pace.perWeekNeeded).toBe(1);
  });

  it('is missed after the year ends without the target', () => {
    const pace = computeGoalPace(52, 40, 2026, new Date(2027, 0, 3));
    expect(pace.status).toBe('missed');
    expect(pace.difference).toBe(-12);
    expect(pace.perWeekNeeded).toBe(0);
  });

  it('needs everything left in the final week and survives bad targets', () => {
    const lastDay = computeGoalPace(52, 50, 2027, new Date(2027, 11, 31, 20));
    expect(lastDay.status).toBe('behind');
    expect(lastDay.perWeekNeeded).toBe(2);

    const zeroTarget = computeGoalPace(0, 0, 2027, midYear);
    expect(zeroTarget.fraction).toBe(0);
    expect(Number.isFinite(zeroTarget.perWeekNeeded)).toBe(true);
  });
});

describe('goal helpers', () => {
  it('clamps typed targets into the server limits', () => {
    expect(clampTarget(Number.NaN, 1, 1000)).toBe(1);
    expect(clampTarget(0, 1, 1000)).toBe(1);
    expect(clampTarget(5000, 1, 1000)).toBe(1000);
    expect(clampTarget(12.6, 1, 1000)).toBe(13);
  });

  it('builds the goal path with an encoded time zone', () => {
    expect(buildWatchGoalPath(2027, 'Europe/Istanbul')).toBe('/api/watch-goals/2027?timeZone=Europe%2FIstanbul');
    expect(buildWatchGoalPath(2027)).toBe('/api/watch-goals/2027');
  });

  it('offers next year only from December 15 on this year', () => {
    expect(shouldOfferNextYearGoal(2026, new Date(2026, 11, 14))).toBe(false);
    expect(shouldOfferNextYearGoal(2026, new Date(2026, 11, 15))).toBe(true);
    expect(shouldOfferNextYearGoal(2025, new Date(2026, 11, 20))).toBe(false);
    expect(shouldOfferNextYearGoal(2027, new Date(2027, 0, 5))).toBe(false);
  });

  it('lists this year and next, plus last year only when asked for', () => {
    expect(selectableGoalYears(2026)).toEqual([2026, 2027]);
    expect(selectableGoalYears(2026, 2025)).toEqual([2025, 2026, 2027]);
    expect(selectableGoalYears(2026, 2019)).toEqual([2026, 2027]);
  });

  it('prompts on Home only from December 15 through January', () => {
    expect(homeGoalPromptYear(new Date(2026, 11, 14))).toBeNull();
    expect(homeGoalPromptYear(new Date(2026, 11, 15))).toBe(2027);
    expect(homeGoalPromptYear(new Date(2027, 0, 31))).toBe(2027);
    expect(homeGoalPromptYear(new Date(2027, 1, 1))).toBeNull();
    expect(homeGoalPromptYear(new Date(2027, 6, 1))).toBeNull();
  });
});
