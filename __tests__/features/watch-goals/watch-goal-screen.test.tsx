import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { api } from '@/api/client';
import { WatchGoalScreen } from '@/features/watch-goals/components/WatchGoalScreen';
import type { WatchGoal } from '@/features/watch-goals/watch-goals';
import { initI18nForTests, t } from '../../i18n/i18n-test-utils';

const mockBack = jest.fn();
let mockParams: { year?: string } = {};

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn(), back: mockBack }),
  useLocalSearchParams: () => mockParams,
}));

jest.mock('@/features/details/shared/components/DetailScreenScaffold', () => ({
  DetailBackButton: () => null,
}));

jest.mock('@/features/insights/utils/insights-timezone', () => ({
  getInsightsTimeZone: () => 'Europe/Istanbul',
}));

jest.mock('@/api/client', () => ({
  api: { get: jest.fn(), put: jest.fn(), delete: jest.fn() },
}));

const mockedApi = api as unknown as { get: jest.Mock; put: jest.Mock; delete: jest.Mock };
const thisYear = new Date().getFullYear();

function response(year: number, goal: WatchGoal['goal']): WatchGoal {
  return {
    year,
    goal,
    progress: { moviesWatched: 3, moviesByMonth: Array(12).fill(0), yearOnlyMovies: 0, showsCompleted: 0 },
  };
}

function renderScreen() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <WatchGoalScreen />
    </QueryClientProvider>,
  );
}

describe('WatchGoalScreen', () => {
  beforeAll(async () => {
    await initI18nForTests('en');
  });

  beforeEach(() => {
    jest.clearAllMocks();
    mockParams = {};
  });

  it('saves a new goal for the requested year with the device time zone', async () => {
    mockParams = { year: String(thisYear + 1) };
    mockedApi.get.mockResolvedValue(response(thisYear + 1, null));
    mockedApi.put.mockImplementation(async (_path: string, body: { movieTarget: number; showTarget: number | null }) =>
      response(thisYear + 1, { ...body, updatedAtUtc: '2027-01-01T00:00:00Z' }));

    renderScreen();
    await waitFor(() => expect(screen.getByTestId('goal-save')).toBeTruthy());

    fireEvent.press(screen.getByTestId('goal-preset-100'));
    fireEvent.press(screen.getByTestId('goal-save'));

    await waitFor(() => expect(mockBack).toHaveBeenCalled());
    expect(mockedApi.put).toHaveBeenCalledWith(
      `/api/watch-goals/${thisYear + 1}?timeZone=Europe%2FIstanbul`,
      { movieTarget: 100, showTarget: null },
    );
    expect(screen.queryByTestId('goal-remove')).toBeNull();
  });

  it('loads the saved goal into the form, sends the show target and clamps typed values', async () => {
    mockedApi.get.mockResolvedValue(response(thisYear, { movieTarget: 24, showTarget: 6, updatedAtUtc: 'x' }));
    mockedApi.put.mockImplementation(async (_path: string, body: { movieTarget: number; showTarget: number | null }) =>
      response(thisYear, { ...body, updatedAtUtc: 'y' }));

    renderScreen();
    await waitFor(() => expect(screen.getByTestId('goal-movie-target-input').props.value).toBe('24'));
    expect(screen.getByTestId('goal-show-target-input').props.value).toBe('6');

    fireEvent.changeText(screen.getByTestId('goal-movie-target-input'), '99999');
    fireEvent.press(screen.getByTestId('goal-show-target-plus'));
    fireEvent.press(screen.getByTestId('goal-save'));

    await waitFor(() => expect(mockedApi.put).toHaveBeenCalled());
    // The field keeps four digits; anything over the limit is clamped to 1000.
    expect(mockedApi.put.mock.calls[0][1]).toEqual({ movieTarget: 1000, showTarget: 7 });
  });

  it('removes a goal and shows a server error instead of leaving', async () => {
    mockedApi.get.mockResolvedValue(response(thisYear, { movieTarget: 24, showTarget: null, updatedAtUtc: 'x' }));
    mockedApi.delete.mockResolvedValue(undefined);
    mockedApi.put.mockRejectedValue(new Error('offline'));

    renderScreen();
    await waitFor(() => expect(screen.getByTestId('goal-remove')).toBeTruthy());

    fireEvent.press(screen.getByTestId('goal-save'));
    await waitFor(() => expect(screen.getByText(t('watchGoals.saveError'))).toBeTruthy());
    expect(mockBack).not.toHaveBeenCalled();

    fireEvent.press(screen.getByTestId('goal-remove'));
    await waitFor(() => expect(mockedApi.delete).toHaveBeenCalledWith(`/api/watch-goals/${thisYear}`));
  });
});
