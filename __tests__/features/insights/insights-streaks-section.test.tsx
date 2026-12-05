import { render, screen } from '@testing-library/react-native';
import { InsightsStreaksSection } from '@/features/insights/components/InsightsStreaksSection';

describe('InsightsStreaksSection', () => {
  it('shows the live streak, the best run and the puzzles solved', () => {
    render(
      <InsightsStreaksSection
        streaks={{
          currentWatchStreakDays: 4,
          longestWatchStreakDays: 11,
          currentDailyStreakDays: 2,
          longestDailyStreakDays: 9,
          dailyPuzzlesSolved: 15,
        }}
      />,
    );

    expect(screen.getByText('Streaks')).toBeTruthy();
    expect(screen.getByText('4')).toBeTruthy();
    expect(screen.getByText('2')).toBeTruthy();
    expect(screen.getByText('Best · 11 days')).toBeTruthy();
    expect(screen.getByText('Best · 9 days')).toBeTruthy();
    expect(screen.getByText('15 puzzles solved')).toBeTruthy();
  });

  it('invites the player to start when nothing has run yet', () => {
    render(
      <InsightsStreaksSection
        streaks={{
          currentWatchStreakDays: 0,
          longestWatchStreakDays: 0,
          currentDailyStreakDays: 0,
          longestDailyStreakDays: 0,
          dailyPuzzlesSolved: 0,
        }}
      />,
    );

    expect(screen.getByText('Watch something today to start a streak.')).toBeTruthy();
    expect(screen.getByText("Solve today's puzzle to start a streak.")).toBeTruthy();
    expect(screen.queryByText(/puzzles solved/)).toBeNull();
  });

  it('keeps a lapsed streak at zero while still showing the best run', () => {
    render(
      <InsightsStreaksSection
        streaks={{
          currentWatchStreakDays: 0,
          longestWatchStreakDays: 6,
          currentDailyStreakDays: 0,
          longestDailyStreakDays: 3,
          dailyPuzzlesSolved: 4,
        }}
      />,
    );

    expect(screen.getByText('Best · 6 days')).toBeTruthy();
    expect(screen.getByTestId('insights-streak-puzzle')).toBeTruthy();
    expect(screen.queryByText('Watch something today to start a streak.')).toBeNull();
  });

  it('shows the activity and weekly streaks with this week progress', () => {
    render(
      <InsightsStreaksSection
        streaks={{
          currentWatchStreakDays: 1,
          longestWatchStreakDays: 1,
          currentDailyStreakDays: 0,
          longestDailyStreakDays: 0,
          dailyPuzzlesSolved: 0,
          currentActivityStreakDays: 5,
          longestActivityStreakDays: 12,
          currentActivityWeeks: 3,
          longestActivityWeeks: 6,
          activeDaysThisWeek: 2,
        }}
      />,
    );

    expect(screen.getByTestId('insights-streak-activity')).toBeTruthy();
    expect(screen.getByTestId('insights-streak-weekly')).toBeTruthy();
    expect(screen.getByText('5')).toBeTruthy();
    expect(screen.getByText('3')).toBeTruthy();
    expect(screen.getByText('Best · 12 days')).toBeTruthy();
    expect(screen.getByText('Best · 6 weeks')).toBeTruthy();
    expect(screen.getByText('2/3 active days this week')).toBeTruthy();
  });

  it('hides the activity rows when the server predates them', () => {
    render(
      <InsightsStreaksSection
        streaks={{
          currentWatchStreakDays: 1,
          longestWatchStreakDays: 1,
          currentDailyStreakDays: 0,
          longestDailyStreakDays: 0,
          dailyPuzzlesSolved: 0,
        }}
      />,
    );

    expect(screen.queryByTestId('insights-streak-activity')).toBeNull();
    expect(screen.queryByTestId('insights-streak-weekly')).toBeNull();
  });
});
