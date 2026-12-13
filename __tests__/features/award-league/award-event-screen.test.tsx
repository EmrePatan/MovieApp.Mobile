import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { useAwardEvent } from '@/features/award-league/hooks/useAwardEvent';
import { useAwardLeaderboard } from '@/features/award-league/hooks/useAwardLeaderboard';
import AwardEventScreen from '../../../app/(tabs)/(app-shell)/awards/[slug]';
import AwardEventsScreen from '../../../app/(tabs)/(app-shell)/awards/index';
import { category, detail, nominee } from './award-league-fixtures';

const mockPush = jest.fn();
const mockUseAuth = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush, back: jest.fn() }),
  useSegments: jest.fn(() => []),
  useLocalSearchParams: () => ({ slug: 'oscars-2027' }),
}));

jest.mock('@/auth/useAuth', () => ({ useAuth: () => mockUseAuth() }));
// Covered in social/award-picks-post.test.tsx; it needs a query client.
jest.mock('@/features/award-league/components/AwardFeedShare', () => ({ AwardFeedShare: () => null }));

jest.mock('@/features/award-league/hooks/useAwardEvent', () => ({ useAwardEvent: jest.fn() }));
jest.mock('@/features/award-league/hooks/useAwardLeaderboard', () => ({ useAwardLeaderboard: jest.fn() }));
jest.mock('@/features/award-league/hooks/useAwardEvents', () => ({
  useAwardEvents: () => ({
    data: [
      {
        slug: 'oscars-2027',
        name: '99th Academy Awards',
        status: 'open',
        ceremonyAtUtc: '2099-03-15T00:00:00Z',
        predictionsLockAtUtc: '2099-03-14T23:00:00Z',
        categoryCount: 24,
        myPickCount: 6,
        myResult: null,
      },
    ],
    isLoading: false,
    isRefetching: false,
    error: null,
    refetch: jest.fn(),
  }),
}));

function game(overrides: Record<string, unknown> = {}) {
  return {
    detail: detail(),
    isLoading: false,
    loadError: null,
    isRefetching: false,
    reload: jest.fn(),
    pick: jest.fn(),
    pickError: null,
    clearPickError: jest.fn(),
    ...overrides,
  };
}

const scored = detail({
  status: 'scored',
  predictionsLockAtUtc: '2020-01-01T00:00:00Z',
  categories: [
    category(
      'best-picture',
      [
        nominee('a', { displayName: 'Film A', isWinner: true, pickCount: 3 }),
        nominee('b', { displayName: 'Film B', isWinner: false, pickCount: 1 }),
      ],
      { myNomineeId: 'a', totalPicks: 4 },
    ),
    category(
      'best-actor',
      [nominee('c', { isWinner: false, pickCount: 2 }), nominee('d', { isWinner: true, pickCount: 2 })],
      { myNomineeId: 'c', totalPicks: 4 },
    ),
  ],
  myResult: { score: 1, correctCount: 1, pickCount: 2, rank: 3, percentile: 50, playerCount: 40 },
});

describe('award event screen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseAuth.mockReturnValue({ isAuthenticated: true });
    (useAwardLeaderboard as jest.Mock).mockReturnValue({ data: undefined, isLoading: false, error: null, refetch: jest.fn() });
  });

  it('takes a pick while open and shows ballot progress', () => {
    const pick = jest.fn();
    (useAwardEvent as jest.Mock).mockReturnValue(game({ pick }));

    render(<AwardEventScreen />);

    expect(screen.getByText('99th Academy Awards')).toBeTruthy();
    expect(screen.getByText('Best Picture')).toBeTruthy();
    expect(screen.getByTestId('award-progress').props.children).toBe('0 of 2 picked');
    fireEvent.press(screen.getByTestId('award-nominee-b'));
    expect(pick).toHaveBeenCalledWith('best-picture', 'b');
  });

  it('offers to share my picks only once I have picked something and there is no result yet', () => {
    (useAwardEvent as jest.Mock).mockReturnValue(game());
    const { unmount } = render(<AwardEventScreen />);
    expect(screen.queryByTestId('award-open-picks-share')).toBeNull();
    unmount();

    const picked = detail();
    picked.categories[0] = { ...picked.categories[0], myNomineeId: 'a' };
    (useAwardEvent as jest.Mock).mockReturnValue(game({ detail: picked }));
    render(<AwardEventScreen />);

    expect(screen.getByTestId('award-open-picks-share')).toBeTruthy();
    fireEvent.press(screen.getByTestId('award-open-picks-share'));
    expect(screen.getByTestId('award-picks-row-best-picture')).toBeTruthy();
    expect(screen.queryByTestId('award-picks-row-best-actor')).toBeNull();
  });

  it('does not take picks once the lock time has passed, even if the status still says open', () => {
    const pick = jest.fn();
    (useAwardEvent as jest.Mock).mockReturnValue(game({ pick, detail: detail({ predictionsLockAtUtc: '2020-01-01T00:00:00Z' }) }));

    render(<AwardEventScreen />);
    fireEvent.press(screen.getByTestId('award-nominee-b'));

    expect(pick).not.toHaveBeenCalled();
    expect(screen.queryByTestId('award-progress')).toBeNull();
    expect(screen.getByTestId('award-status-line').props.children).toBe('Picks are closed. Results after the ceremony.');
  });

  it('shows the locked error the server sent', () => {
    (useAwardEvent as jest.Mock).mockReturnValue(
      game({ pickError: Object.assign(new Error('locked'), { status: 409, kind: 'conflict', name: 'ApiError' }) }),
    );

    render(<AwardEventScreen />);

    expect(screen.getByTestId('award-pick-error')).toBeTruthy();
  });

  it('marks winners, right and wrong picks, the split and my result once scored', () => {
    (useAwardEvent as jest.Mock).mockReturnValue(game({ detail: scored }));

    render(<AwardEventScreen />);

    expect(screen.getByTestId('award-winner-a')).toBeTruthy();
    expect(screen.getByTestId('award-outcome-best-picture')).toBeTruthy();
    expect(screen.getByLabelText('Right')).toBeTruthy();
    expect(screen.getByLabelText('Missed')).toBeTruthy();
    expect(screen.getByText('75%')).toBeTruthy();
    expect(screen.getByText('1/2 right · Top 8%')).toBeTruthy();
    expect(screen.getByTestId('award-open-share')).toBeTruthy();
  });

  it('lists the leaderboard with a private player and me', () => {
    (useAwardEvent as jest.Mock).mockReturnValue(game({ detail: scored }));
    (useAwardLeaderboard as jest.Mock).mockReturnValue({
      data: {
        scope: 'global',
        status: 'scored',
        playerCount: 40,
        entries: [
          { rank: 1, score: 2, correctCount: 2, isMe: false, user: { id: 'u1', userName: 'ada', displayName: 'Ada', avatarUrl: null } },
          { rank: 1, score: 2, correctCount: 2, isMe: false, user: null },
          { rank: 3, score: 1, correctCount: 1, isMe: true, user: { id: 'me', userName: 'me', displayName: 'Me', avatarUrl: null } },
        ],
        me: scored.myResult,
      },
      isLoading: false,
      error: null,
      refetch: jest.fn(),
    });

    render(<AwardEventScreen />);
    fireEvent.press(screen.getByTestId('award-tab-leaderboard'));

    expect(screen.getByText('Ada')).toBeTruthy();
    expect(screen.getByText('Private player')).toBeTruthy();
    expect(screen.getByTestId('award-leaderboard-row-me')).toBeTruthy();
    expect(screen.queryByTestId('award-leaderboard-me')).toBeNull();
    expect(screen.getByText('40 players')).toBeTruthy();
  });

  it('asks a signed-out visitor to sign in', () => {
    mockUseAuth.mockReturnValue({ isAuthenticated: false });
    (useAwardEvent as jest.Mock).mockReturnValue(game({ detail: null }));

    render(<AwardEventScreen />);
    fireEvent.press(screen.getByText('Sign In'));

    expect(mockPush).toHaveBeenCalledWith('/(auth)/login');
  });

  it('opens an event from the list', () => {
    render(<AwardEventsScreen />);

    expect(screen.getByText('6 of 24 picked')).toBeTruthy();
    fireEvent.press(screen.getByTestId('award-event-oscars-2027'));
    expect(mockPush).toHaveBeenCalledWith({ pathname: '/awards/[slug]', params: { slug: 'oscars-2027' } });
  });
});
