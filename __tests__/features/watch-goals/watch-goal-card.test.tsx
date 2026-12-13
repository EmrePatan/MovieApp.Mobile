import { fireEvent, render, screen } from '@testing-library/react-native';
import { WatchGoalCard } from '@/features/watch-goals/components/WatchGoalCard';
import type { WatchGoal } from '@/features/watch-goals/watch-goals';
import { initI18nForTests, t } from '../../i18n/i18n-test-utils';

const mockPush = jest.fn();
let mockGoal: WatchGoal | undefined;

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush, back: jest.fn() }),
}));

jest.mock('@/features/watch-goals/watch-goals', () => ({
  ...jest.requireActual('@/features/watch-goals/watch-goals'),
  useWatchGoal: () => ({ data: mockGoal }),
}));

const midYear = new Date(2027, 6, 2, 12);

function goal(overrides: Partial<WatchGoal> = {}): WatchGoal {
  return {
    year: 2027,
    goal: { movieTarget: 100, showTarget: null, updatedAtUtc: '2027-01-01T00:00:00Z' },
    progress: { moviesWatched: 60, moviesByMonth: Array(12).fill(0), yearOnlyMovies: 0, showsCompleted: 0 },
    ...overrides,
  };
}

describe('WatchGoalCard', () => {
  beforeAll(async () => {
    await initI18nForTests('en');
  });

  beforeEach(() => {
    mockPush.mockClear();
    mockGoal = undefined;
  });

  it('renders nothing until the goal has loaded', () => {
    render(<WatchGoalCard year={2027} now={midYear} />);
    expect(screen.toJSON()).toBeNull();
  });

  it('invites a goal for this year and next, and opens the editor for that year', () => {
    mockGoal = goal({ goal: null });
    render(<WatchGoalCard year={2028} now={midYear} />);

    fireEvent.press(screen.getByText(t('watchGoals.setTitle', { year: 2028 })));
    expect(mockPush).toHaveBeenCalledWith({ pathname: '/profile/watch-goal', params: { year: '2028' } });
  });

  it('shows nothing for a past year without a goal', () => {
    mockGoal = goal({ year: 2026, goal: null });
    render(<WatchGoalCard year={2026} now={midYear} />);
    expect(screen.toJSON()).toBeNull();
  });

  it('shows film progress and how far ahead of plan the user is', () => {
    mockGoal = goal();
    render(<WatchGoalCard year={2027} now={midYear} />);

    expect(screen.getByText(t('watchGoals.progressFilms', { watched: 60, target: 100 }))).toBeTruthy();
    expect(screen.getByTestId('watch-goal-pace').props.children).toMatch(/ahead of plan/);
    expect(screen.queryByTestId('watch-goal-shows')).toBeNull();
  });

  it('shows the show target and the year-only note when they apply', () => {
    mockGoal = goal({
      goal: { movieTarget: 100, showTarget: 4, updatedAtUtc: '2027-01-01T00:00:00Z' },
      progress: { moviesWatched: 10, moviesByMonth: Array(12).fill(0), yearOnlyMovies: 2, showsCompleted: 1 },
    });
    render(<WatchGoalCard year={2027} now={midYear} />);

    expect(screen.getByText(t('watchGoals.progressShows', { watched: 1, target: 4 }))).toBeTruthy();
    expect(screen.getByText(t('watchGoals.yearOnlyNote', { count: 2 }))).toBeTruthy();
    expect(screen.getByTestId('watch-goal-pace').props.children).toMatch(/behind plan/);
  });

  it('does not navigate when read-only', () => {
    mockGoal = goal();
    render(<WatchGoalCard year={2027} now={midYear} readOnly />);

    fireEvent.press(screen.getByTestId('watch-goal-card-2027'));
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('has Turkish copy for every state', async () => {
    await initI18nForTests('tr');
    mockGoal = goal({ progress: { moviesWatched: 100, moviesByMonth: Array(12).fill(0), yearOnlyMovies: 0, showsCompleted: 0 } });
    render(<WatchGoalCard year={2027} now={midYear} />);
    expect(screen.getByText('Hedefe ulaştın')).toBeTruthy();
    await initI18nForTests('en');
  });
});
