import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { DetailActionBar } from '@/features/details/shared/components/DetailActionBar';
import { useFavoriteStatus } from '@/features/favorites/hooks/useFavoriteStatus';
import { useToggleFavorite } from '@/features/favorites/hooks/useFavoriteMutations';
import { useWatchlistMembership } from '@/features/watchlists/hooks/useWatchlists';
import { useMovieWatchStatus } from '@/features/watch-history/hooks/useMovieWatchStatus';
import { useTvShowProgress } from '@/features/watch-history/hooks/useTvShowProgress';
import {
  useToggleMovieWatched,
  useToggleTvShowWatched,
} from '@/features/watch-history/hooks/useWatchHistoryMutations';

const mockFavoriteMutate = jest.fn();
const mockWatchedMutate = jest.fn();
const mockRequireAuth = jest.fn(() => true);

jest.mock('@/features/library-actions/hooks/useCatalogDetailLibraryActions', () => ({
  useCatalogDetailLibraryActions: () => ({
    batchPending: false,
    batchFailed: true,
    batchHydrated: false,
    deferIndividualStatusQueries: false,
  }),
}));

jest.mock('@/hooks/useRequireAuth', () => ({
  useRequireAuth: () => ({
    isAuthenticated: true,
    requireAuth: mockRequireAuth,
  }),
}));

jest.mock('@/features/favorites/hooks/useFavoriteStatus', () => ({
  useFavoriteStatus: jest.fn(),
}));

jest.mock('@/features/favorites/hooks/useFavoriteMutations', () => ({
  useToggleFavorite: jest.fn(),
}));

jest.mock('@/features/watchlists/hooks/useWatchlists', () => ({
  useWatchlistMembership: jest.fn(),
}));

jest.mock('@/features/watch-history/hooks/useMovieWatchStatus', () => ({
  useMovieWatchStatus: jest.fn(),
}));

jest.mock('@/features/watch-history/hooks/useEpisodeWatchStatus', () => ({
  useEpisodeWatchStatus: jest.fn(),
}));

jest.mock('@/features/watch-history/hooks/useTvShowProgress', () => ({
  useTvShowProgress: jest.fn(),
}));

jest.mock('@/features/watch-history/hooks/useWatchHistoryMutations', () => ({
  useToggleMovieWatched: jest.fn(),
  useToggleTvShowWatched: jest.fn(),
  useToggleEpisodeWatched: jest.fn(),
}));

jest.mock('@/features/watchlists/components/WatchlistPickerModal', () => ({
  WatchlistPickerModal: () => null,
}));

jest.mock('@/features/follows/components/FollowButton', () => {
  const { Text } = require('react-native');

  return {
    FollowButton: () => <Text>Follow</Text>,
  };
});

jest.mock('@/features/follows/components/MovieFollowButton', () => {
  const { Text } = require('react-native');

  return {
    // The real button renders nothing in this mode unless the user already follows.
    MovieFollowButton: ({ onlyWhenFollowing }: { onlyWhenFollowing?: boolean }) =>
      onlyWhenFollowing ? null : <Text>MovieFollow</Text>,
  };
});

describe('DetailActionBar premium circular actions', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (useFavoriteStatus as jest.Mock).mockReturnValue({ data: false, isLoading: false });
    (useToggleFavorite as jest.Mock).mockReturnValue({ mutate: mockFavoriteMutate, isPending: false });
    (useWatchlistMembership as jest.Mock).mockReturnValue({ data: {}, isLoading: false });
    (useMovieWatchStatus as jest.Mock).mockReturnValue({ data: { isWatched: false }, isLoading: false });
    (useTvShowProgress as jest.Mock).mockReturnValue({ data: undefined, isLoading: false });
    (useToggleMovieWatched as jest.Mock).mockReturnValue({ mutate: mockWatchedMutate, isPending: false });
    (useToggleTvShowWatched as jest.Mock).mockReturnValue({ mutate: jest.fn(), isPending: false });
  });

  it('renders circular action labels', () => {
    render(<DetailActionBar contentType="movie" contentId="movie-id" showWatched />);

    expect(screen.getByText('Favorite')).toBeTruthy();
    expect(screen.getByText('Watchlist')).toBeTruthy();
    expect(screen.getByText('Watched')).toBeTruthy();
  });

  it('submits favorite mutation without extra calls', () => {
    render(<DetailActionBar contentType="movie" contentId="movie-id" showWatched />);

    fireEvent.press(screen.getByLabelText('Add to favorites'));

    expect(mockFavoriteMutate).toHaveBeenCalledTimes(1);
    expect(mockFavoriteMutate).toHaveBeenCalledWith(false, expect.any(Object));
  });

  it('disables favorite with spinner while mutation is pending', () => {
    (useToggleFavorite as jest.Mock).mockReturnValue({ mutate: mockFavoriteMutate, isPending: true });

    render(<DetailActionBar contentType="movie" contentId="movie-id" showWatched />);

    const button = screen.getByLabelText('Add to favorites');
    expect(button.props.accessibilityState.busy).toBe(true);
    expect(button.props.accessibilityState.disabled).toBe(true);
  });

  it('does not render Follow on movie detail', () => {
    render(<DetailActionBar contentType="movie" contentId="movie-id" showWatched />);

    expect(screen.queryByText('Follow')).toBeNull();
    expect(screen.getByText('Watched')).toBeTruthy();
  });

  it('keeps movie follow visible when watched is hidden for upcoming releases', () => {
    render(
      <DetailActionBar
        contentType="movie"
        contentId="movie-id"
        showWatched={false}
        showReleaseAlert
      />,
    );

    expect(screen.queryByText('Watched')).toBeNull();
    expect(screen.getByText('MovieFollow')).toBeTruthy();
    expect(screen.getByText('Favorite')).toBeTruthy();
    expect(screen.getByText('Watchlist')).toBeTruthy();
  });

  it('25. reflows action bar without follow slot when hidden', () => {
    render(
      <DetailActionBar
        contentType="tv"
        contentId="tv-id"
        showWatched
        showFollow={false}
      />,
    );

    expect(screen.queryByText('Follow')).toBeNull();
    expect(screen.getByText('Watched')).toBeTruthy();
  });

  it('hides movie release alert when showReleaseAlert is false', () => {
    render(
      <DetailActionBar
        contentType="movie"
        contentId="movie-id"
        showWatched
        showReleaseAlert={false}
      />,
    );

    expect(screen.queryByText('MovieFollow')).toBeNull();
    expect(screen.getByText('Watched')).toBeTruthy();
  });
});
