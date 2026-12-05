import { fireEvent, screen } from '@testing-library/react-native';
import { LibraryWatchlistDetailContent } from '@/features/library/components/LibraryWatchlistDetailContent';
import { renderWithProviders } from '../../utils/render-with-providers';
const mockPush = jest.fn();
const mockBack = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush, back: mockBack }),
  useSegments: () => ['watchlist', 'wl-1'],
}));

jest.mock('@/auth/useAuth', () => ({
  useAuth: jest.fn(() => ({ isAuthenticated: true, user: { id: 'viewer-1' } })),
}));

const mockLeaveMutate = jest.fn();

jest.mock('@/features/watchlists/hooks/useSharedWatchlist', () => ({
  useRemoveWatchlistMember: () => ({ mutate: mockLeaveMutate, isPending: false }),
}));

jest.mock('@/features/browse-quick-actions/hooks/useBrowsePosterQuickActions', () => ({
  buildBrowseQuickActionsTarget: (input: {
    contentId: string;
    contentType: 'movie' | 'tv';
    title: string;
    posterUrl: string | null;
  }) => input,
  useBrowsePosterQuickActions: () => ({
    supported: false,
    isWatched: false,
    watchedBusy: false,
    onLongPress: undefined,
    onToggleWatched: undefined,
  }),
}));

const mockRefetchItems = jest.fn();
const mockFetchNextPage = jest.fn();
const mockRefetchWatchlists = jest.fn();

jest.mock('@/features/watchlists/hooks/useWatchlists', () => ({
  useWatchlists: jest.fn(() => ({
    data: [
      {
        id: 'wl-1',
        name: 'Weekend Movies',
        createdAt: '2026-01-01T00:00:00Z',
        updatedAt: '2026-01-02T00:00:00Z',
        itemCount: 1,
      },
    ],
    isRefetching: false,
    refetch: mockRefetchWatchlists,
  })),
}));

jest.mock('@/features/watchlists/hooks/useWatchlistItems', () => ({
  useWatchlistItems: jest.fn(() => ({
    data: {
      pages: [
        {
          movies: [
            {
              id: 'movie-1',
              title: 'Interstellar',
              posterPath: '/poster.jpg',
              releaseDate: '2014-11-05',
              voteAverage: 8.5,
              createdAt: '2026-01-01T00:00:00Z',
            },
          ],
          tvShows: [],
          page: 1,
          pageSize: 20,
          totalCount: 1,
          totalPages: 1,
          hasNextPage: false,
          hasPreviousPage: false,
        },
      ],
    },
    isLoading: false,
    isError: false,
    isRefetching: false,
    isFetching: false,
    isFetchingNextPage: false,
    hasNextPage: false,
    refetch: mockRefetchItems,
    fetchNextPage: mockFetchNextPage,
  })),
}));

const mockDeleteMutate = jest.fn();
const mockRemoveMutate = jest.fn();

jest.mock('@/features/watchlists/components/RenameWatchlistModal', () => {
  const mockReact = require('react');
  const { Text } = require('react-native');

  return {
    RenameWatchlistModal: ({
      visible,
      initialName,
    }: {
      visible: boolean;
      initialName: string;
    }) =>
      visible
        ? mockReact.createElement(Text, { testID: 'rename-watchlist-modal' }, initialName)
        : null,
  };
});

const mockRenameMutate = jest.fn();

jest.mock('@/features/watchlist-share/hooks/useWatchlistShareActions', () => ({
  useWatchlistShareActions: jest.fn(() => ({
    presentFromListOptions: jest.fn(),
    presentShareFlow: jest.fn(),
  })),
}));

jest.mock('@/features/watchlists/hooks/useWatchlistMutations', () => ({
  useDeleteWatchlistMutation: jest.fn(() => ({
    mutate: mockDeleteMutate,
    isPending: false,
  })),
  useRenameWatchlistMutation: jest.fn(() => ({
    mutate: mockRenameMutate,
    isPending: false,
  })),
  useRemoveWatchlistItemMutation: jest.fn(() => ({
    mutate: mockRemoveMutate,
    isPending: false,
  })),
}));

function flattenStyle(style: unknown): Record<string, unknown> {
  if (!style) {
    return {};
  }

  if (Array.isArray(style)) {
    return style.reduce<Record<string, unknown>>(
      (acc, item) => ({ ...acc, ...flattenStyle(item) }),
      {},
    );
  }

  return style as Record<string, unknown>;
}

describe('LibraryWatchlistDetailContent', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders the selected watchlist contents', () => {
    renderWithProviders(<LibraryWatchlistDetailContent watchlistId="wl-1" />);

    expect(screen.getByTestId('library-watchlist-detail')).toBeTruthy();
    expect(screen.getByText('Weekend Movies')).toBeTruthy();
    expect(screen.getByLabelText('Interstellar, Watchlist')).toBeTruthy();
  });

  it('lets the multi-column grid measure rows instead of supplying fixed item layouts', () => {
    renderWithProviders(<LibraryWatchlistDetailContent watchlistId="wl-1" />);

    // FlatList passes row indexes to getItemLayout and the list header height is dynamic.
    expect(screen.getByTestId('library-watchlist-detail').props.getItemLayout).toBeUndefined();
  });

  it('does not show Delete List as a permanent primary action', () => {
    renderWithProviders(<LibraryWatchlistDetailContent watchlistId="wl-1" />);

    expect(screen.queryByText('Delete List')).toBeNull();
  });

  it('exposes rename and delete actions through the overflow menu', () => {
    renderWithProviders(<LibraryWatchlistDetailContent watchlistId="wl-1" />);

    fireEvent.press(screen.getByLabelText('Watchlist options'));

    expect(screen.getByTestId('watchlist-list-options-sheet')).toBeTruthy();
    expect(screen.getByText('List options')).toBeTruthy();
    expect(screen.getByTestId('watchlist-rename-option')).toBeTruthy();
    expect(screen.getByTestId('watchlist-delete-option')).toBeTruthy();
  });

  it('opens rename list modal from the overflow menu', () => {
    renderWithProviders(<LibraryWatchlistDetailContent watchlistId="wl-1" />);

    fireEvent.press(screen.getByLabelText('Watchlist options'));
    fireEvent.press(screen.getByTestId('watchlist-rename-option'));

    expect(screen.getByTestId('rename-watchlist-modal')).toHaveTextContent('Weekend Movies');
  });

  it('still confirms and deletes the list from the overflow action', () => {
    renderWithProviders(<LibraryWatchlistDetailContent watchlistId="wl-1" />);

    fireEvent.press(screen.getByLabelText('Watchlist options'));
    fireEvent.press(screen.getByTestId('watchlist-delete-option'));

    expect(screen.getByText('Delete list')).toBeTruthy();
    expect(screen.getByText('Delete "Weekend Movies"? This cannot be undone.')).toBeTruthy();

    fireEvent.press(screen.getByTestId('watchlist-delete-confirm-button'));

    expect(mockDeleteMutate).toHaveBeenCalledWith('wl-1', expect.any(Object));
  });

  it('shows All, Movies, and TV Shows filters without People', () => {
    renderWithProviders(<LibraryWatchlistDetailContent watchlistId="wl-1" />);

    expect(screen.getByLabelText('Filter All')).toBeTruthy();
    expect(screen.getByLabelText('Filter Movies')).toBeTruthy();
    expect(screen.getByLabelText('Filter TV Shows')).toBeTruthy();
    expect(screen.queryByLabelText('Filter People')).toBeNull();
  });

  it('shows filters and labeled sort chips in a controls panel', () => {
    renderWithProviders(<LibraryWatchlistDetailContent watchlistId="wl-1" />);

    expect(screen.getByLabelText('Filter All')).toBeTruthy();
    expect(screen.queryByText('Sort')).toBeNull();
    expect(screen.getByLabelText('Sort by Recently Added')).toBeTruthy();
    expect(screen.getByLabelText('Sort by Title A–Z')).toBeTruthy();
    expect(screen.getByLabelText('Sort by Rating')).toBeTruthy();

    fireEvent.press(screen.getByLabelText('Sort by Title A–Z'));
    expect(screen.getByLabelText('Sort by Title A–Z')).toBeTruthy();
  });

  it('does not show a permanent remove control in the normal row state', () => {
    renderWithProviders(<LibraryWatchlistDetailContent watchlistId="wl-1" />);

    expect(screen.queryByLabelText('Remove Interstellar from this list')).toBeNull();
  });

  it('keeps item removal reachable through accessibility action', () => {
    renderWithProviders(<LibraryWatchlistDetailContent watchlistId="wl-1" />);

    fireEvent(
      screen.getByRole('button', { name: 'Interstellar, Watchlist' }),
      'accessibilityAction',
      { nativeEvent: { actionName: 'remove' } },
    );

    expect(mockRemoveMutate).toHaveBeenCalledWith(
      { contentType: 'movie', contentId: 'movie-1' },
      expect.any(Object),
    );
  });

  it('keeps back navigation affordance intact', () => {
    renderWithProviders(<LibraryWatchlistDetailContent watchlistId="wl-1" />);

    expect(screen.getByLabelText('Back')).toBeTruthy();
  });

  it('renders title inline with back and overflow in a single toolbar row', () => {
    renderWithProviders(<LibraryWatchlistDetailContent watchlistId="wl-1" />);

    expect(screen.getByText('Weekend Movies')).toBeTruthy();
    expect(screen.getByLabelText('Back')).toBeTruthy();
    expect(screen.getByLabelText('Watchlist options')).toBeTruthy();
    expect(screen.queryByText(/title/)).toBeNull();
  });

  it('does not double-pad the watchlist detail header inside the grid list', () => {
    renderWithProviders(<LibraryWatchlistDetailContent watchlistId="wl-1" />);

    const header = screen.getByTestId('library-watchlist-detail-header');

    expect(flattenStyle(header.props.style).paddingHorizontal).toBeUndefined();
  });

  it('navigates to detail when a watchlist item is pressed', () => {
    renderWithProviders(<LibraryWatchlistDetailContent watchlistId="wl-1" />);

    fireEvent.press(screen.getByLabelText('Interstellar, Watchlist'));

    expect(mockPush).toHaveBeenCalledWith('/movie/movie-1');
  });

  it('does not show adder badges on a single-person list', () => {
    renderWithProviders(<LibraryWatchlistDetailContent watchlistId="wl-1" />);

    expect(screen.queryByTestId('watchlist-item-adder-badge')).toBeNull();
  });

  it('gives a member leave and people, but no owner actions, and shows who added a title', () => {
    const { useWatchlists } = jest.requireMock('@/features/watchlists/hooks/useWatchlists') as {
      useWatchlists: jest.Mock;
    };
    const { useWatchlistItems } = jest.requireMock('@/features/watchlists/hooks/useWatchlistItems') as {
      useWatchlistItems: jest.Mock;
    };
    const ownList = useWatchlists();
    const ownItems = useWatchlistItems();
    const sharedList = {
      ...ownList,
      data: [
        {
          ...ownList.data[0],
          role: 'member',
          memberCount: 1,
          owner: { userId: 'u1', userName: 'ayse', displayName: 'Ayşe', avatarUrl: null },
        },
      ],
    };
    const page = ownItems.data.pages[0];
    const sharedItems = {
      ...ownItems,
      data: {
        pages: [
          {
            ...page,
            movies: [
              {
                ...page.movies[0],
                addedBy: { userId: 'u1', userName: 'ayse', displayName: 'Ayşe', avatarUrl: null, isHidden: false },
              },
            ],
          },
        ],
      },
    };
    useWatchlists.mockImplementation(() => sharedList);
    useWatchlistItems.mockImplementation(() => sharedItems);

    try {
      renderWithProviders(<LibraryWatchlistDetailContent watchlistId="wl-1" />);

      expect(screen.getByText('Shared by Ayşe · 2 people')).toBeTruthy();
      expect(screen.getByTestId('watchlist-item-adder-badge')).toBeTruthy();

      fireEvent.press(screen.getByLabelText('Watchlist options'));

      expect(screen.getByTestId('watchlist-people-option')).toBeTruthy();
      expect(screen.getByTestId('watchlist-leave-option')).toBeTruthy();
      expect(screen.queryByTestId('watchlist-rename-option')).toBeNull();
      expect(screen.queryByTestId('watchlist-delete-option')).toBeNull();

      // Leave confirms inside the sheet (Alert.alert with buttons shows nothing on web).
      fireEvent.press(screen.getByTestId('watchlist-leave-option'));
      expect(mockLeaveMutate).not.toHaveBeenCalled();
      fireEvent.press(screen.getByTestId('watchlist-leave-confirm-button'));
      expect(mockLeaveMutate).toHaveBeenCalledWith('viewer-1', expect.any(Object));

      fireEvent.press(screen.getByText('Cancel'));
      fireEvent.press(screen.getByTestId('watchlist-people-option'));
      expect(mockPush).toHaveBeenCalledWith('/watchlist/members/wl-1');
    } finally {
      useWatchlists.mockImplementation(() => ownList);
      useWatchlistItems.mockImplementation(() => ownItems);
    }
  });
});
