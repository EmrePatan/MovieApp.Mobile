import type { NotificationResponse } from 'expo-notifications';
import {
  buildSocialPushRoute,
  getLastProcessedNotificationResponseKeyForTests,
  getPendingNotificationResponseForTests,
  getNotificationResponseKey,
  parseNotificationIdFromPushData,
  processNotificationResponse,
  resetNotificationBootstrapStateForTests,
  setPendingNotificationResponseForTests,
} from '@/features/notifications/services/notification-bootstrap';

jest.mock('react-native', () => ({
  Platform: { OS: 'ios' },
}));

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn() }),
}));

jest.mock('@tanstack/react-query', () => ({
  useQueryClient: () => ({ invalidateQueries: jest.fn() }),
}));

jest.mock('@/auth/useAuth', () => ({
  useAuth: () => ({ isAuthenticated: true, isLoading: false }),
}));

jest.mock('expo-notifications', () => ({
  setNotificationHandler: jest.fn(),
  addNotificationReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
  addNotificationResponseReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
  getLastNotificationResponseAsync: jest.fn().mockResolvedValue(null),
  addPushTokenListener: jest.fn(() => ({ remove: jest.fn() })),
}));

const mockMarkNotificationRead = jest.fn();
const mockMarkSocialNotificationRead = jest.fn().mockResolvedValue(undefined);

jest.mock('@/features/social/api/social-api', () => ({
  markSocialNotificationRead: (...args: unknown[]) => mockMarkSocialNotificationRead(...args),
}));

jest.mock('@/features/notifications/api/notifications-api', () => ({
  markNotificationRead: (...args: unknown[]) => mockMarkNotificationRead(...args),
}));

function createNotificationResponse(
  data: Record<string, unknown>,
  identifier = 'request-id',
): NotificationResponse {
  return {
    actionIdentifier: 'expo.modules.notifications.actions.DEFAULT',
    notification: {
      date: Date.now(),
      request: {
        identifier,
        content: {
          title: 'Dune: Part Three',
          body: 'Now available',
          data,
        },
        trigger: null,
      },
    },
  } as NotificationResponse;
}

describe('library import push', () => {
  it('opens the import screen when tapped', async () => {
    resetNotificationBootstrapStateForTests();
    const navigate = jest.fn();
    const invalidateNotifications = jest.fn();
    const invalidateLibraryAfterImport = jest.fn();

    await processNotificationResponse(
      createNotificationResponse({ type: 'library-import', jobId: 'job' }, 'import-push'),
      { isAuthenticated: true, navigate, invalidateNotifications, invalidateLibraryAfterImport },
    );

    expect(navigate).toHaveBeenCalledWith('/profile/import');
    expect(invalidateNotifications).toHaveBeenCalled();
    expect(invalidateLibraryAfterImport).toHaveBeenCalled();
  });
});

describe('weekly digest push', () => {
  const titleId = '7c9e6679-7425-40de-944b-e07fc1f90ae7';

  beforeEach(() => {
    jest.clearAllMocks();
    resetNotificationBootstrapStateForTests();
  });

  it.each([
    [{ target: 'movie', targetId: titleId }, `/movie/${titleId}`],
    [{ target: 'tv', targetId: titleId }, `/tv/${titleId}`],
    [{ target: 'leaving-soon' }, '/leaving-soon'],
    [{ target: 'upcoming' }, '/upcoming'],
  ])('opens the right screen for %j', async (target, route) => {
    const navigate = jest.fn();

    await processNotificationResponse(
      createNotificationResponse(
        { type: 'weekly-digest', notificationId: 'digest-1', ...target },
        `digest-${route}`,
      ),
      { isAuthenticated: true, navigate, invalidateNotifications: jest.fn() },
    );

    expect(navigate).toHaveBeenCalledWith(route);
    // It is push-only, so there is no inbox row to mark read.
    expect(mockMarkNotificationRead).not.toHaveBeenCalled();
  });

  it('falls back to the upcoming list for an unknown target or a bad title id', async () => {
    const navigate = jest.fn();
    const options = { isAuthenticated: true, navigate, invalidateNotifications: jest.fn() };

    await processNotificationResponse(
      createNotificationResponse({ type: 'weekly-digest', target: 'tv', targetId: 'not-a-guid' }, 'bad-id'),
      options,
    );
    await processNotificationResponse(
      createNotificationResponse({ type: 'weekly-digest', target: 'elsewhere' }, 'bad-target'),
      options,
    );

    expect(navigate).toHaveBeenNthCalledWith(1, '/upcoming');
    expect(navigate).toHaveBeenNthCalledWith(2, '/upcoming');
  });

  it('waits for sign-in and opens the screen once afterwards', async () => {
    const navigate = jest.fn();
    const response = createNotificationResponse(
      { type: 'weekly-digest', notificationId: 'digest-2', target: 'leaving-soon' },
      'digest-pending',
    );

    await processNotificationResponse(response, {
      isAuthenticated: false,
      navigate,
      invalidateNotifications: jest.fn(),
    });
    expect(navigate).not.toHaveBeenCalled();
    expect(getPendingNotificationResponseForTests()).toBe(response);

    const options = { isAuthenticated: true, navigate, invalidateNotifications: jest.fn() };
    await processNotificationResponse(response, options);
    await processNotificationResponse(response, options);

    expect(navigate).toHaveBeenCalledTimes(1);
    expect(navigate).toHaveBeenCalledWith('/leaving-soon');
  });
});

describe('notification push bootstrap', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    resetNotificationBootstrapStateForTests();
    mockMarkNotificationRead.mockResolvedValue({
      id: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
      readAtUtc: '2026-09-14T19:00:00Z',
      contentType: 'movie',
      contentId: '7c9e6679-7425-40de-944b-e07fc1f90ae7',
    });
  });

  it('parses notificationId from push data', () => {
    expect(
      parseNotificationIdFromPushData({
        notificationId: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
        movieId: 'untrusted-id',
      }),
    ).toBe('3fa85f64-5717-4562-b3fc-2c963f66afa6');
  });

  it('stores pending responses while logged out', async () => {
    const response = createNotificationResponse({
      notificationId: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
      movieId: 'untrusted-id',
    });

    await processNotificationResponse(response, {
      isAuthenticated: false,
      navigate: jest.fn(),
      invalidateNotifications: jest.fn(),
    });

    expect(getPendingNotificationResponseForTests()).toBe(response);
    expect(mockMarkNotificationRead).not.toHaveBeenCalled();
  });

  it('marks notification read and navigates using API response content', async () => {
    const navigate = jest.fn();
    const invalidateNotifications = jest.fn();
    const response = createNotificationResponse({
      notificationId: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
      movieId: 'untrusted-id',
    });

    await processNotificationResponse(response, {
      isAuthenticated: true,
      navigate,
      invalidateNotifications,
    });

    expect(mockMarkNotificationRead).toHaveBeenCalledWith(
      '3fa85f64-5717-4562-b3fc-2c963f66afa6',
    );
    expect(navigate).toHaveBeenCalledWith('/movie/7c9e6679-7425-40de-944b-e07fc1f90ae7');
    expect(invalidateNotifications).toHaveBeenCalled();
    expect(getNotificationResponseKey(response)).toBe(
      getLastProcessedNotificationResponseKeyForTests(),
    );
  });

  it('prevents duplicate navigation when the same response is processed concurrently', async () => {
    let resolveRead: (value: {
      id: string;
      readAtUtc: string;
      contentType: string;
      contentId: string;
    }) => void = () => {};
    mockMarkNotificationRead.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveRead = resolve;
        }),
    );
    const navigate = jest.fn();
    const response = createNotificationResponse({
      notificationId: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
    });
    const options = {
      isAuthenticated: true,
      navigate,
      invalidateNotifications: jest.fn(),
    };

    const first = processNotificationResponse(response, options);
    const second = processNotificationResponse(response, options);
    resolveRead({
      id: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
      readAtUtc: '2026-09-14T19:00:00Z',
      contentType: 'movie',
      contentId: '7c9e6679-7425-40de-944b-e07fc1f90ae7',
    });
    await Promise.all([first, second]);

    expect(mockMarkNotificationRead).toHaveBeenCalledTimes(1);
    expect(navigate).toHaveBeenCalledTimes(1);
  });

  it('prevents duplicate navigation for the same response', async () => {
    const navigate = jest.fn();
    const response = createNotificationResponse({
      notificationId: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
    });

    await processNotificationResponse(response, {
      isAuthenticated: true,
      navigate,
      invalidateNotifications: jest.fn(),
    });

    await processNotificationResponse(response, {
      isAuthenticated: true,
      navigate,
      invalidateNotifications: jest.fn(),
    });

    expect(mockMarkNotificationRead).toHaveBeenCalledTimes(1);
    expect(navigate).toHaveBeenCalledTimes(1);
  });

  it('opens the conversation from a direct-message push', async () => {
    const navigate = jest.fn();
    const invalidateNotifications = jest.fn();

    await processNotificationResponse(
      createNotificationResponse(
        {
          type: 'direct-message',
          conversationId: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
        },
        'dm-request',
      ),
      {
        isAuthenticated: true,
        navigate,
        invalidateNotifications,
      },
    );

    expect(mockMarkNotificationRead).not.toHaveBeenCalled();
    expect(navigate).toHaveBeenCalledWith(
      '/(tabs)/(app-shell)/messages/3fa85f64-5717-4562-b3fc-2c963f66afa6',
    );
    expect(invalidateNotifications).toHaveBeenCalled();
  });

  it('opens the post from a social push and marks the social notification read', async () => {
    const navigate = jest.fn();
    const invalidateNotifications = jest.fn();

    await processNotificationResponse(
      createNotificationResponse(
        {
          type: 'social',
          notificationType: 'CommentReply',
          notificationId: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
          activityId: '7c9e6679-7425-40de-944b-e07fc1f90ae7',
          actorId: '11111111-2222-3333-4444-555555555555',
        },
        'social-request',
      ),
      { isAuthenticated: true, navigate, invalidateNotifications },
    );

    expect(mockMarkNotificationRead).not.toHaveBeenCalled();
    expect(mockMarkSocialNotificationRead).toHaveBeenCalledWith(
      '3fa85f64-5717-4562-b3fc-2c963f66afa6',
    );
    expect(navigate).toHaveBeenCalledWith(
      '/(tabs)/(app-shell)/social/7c9e6679-7425-40de-944b-e07fc1f90ae7',
    );
    expect(invalidateNotifications).toHaveBeenCalled();
  });

  it('routes follow pushes to requests or the follower profile', () => {
    expect(
      buildSocialPushRoute({ notificationType: 'FollowRequest', actorId: 'actor-1' }),
    ).toBe('/(tabs)/(app-shell)/social-requests');
    expect(buildSocialPushRoute({ notificationType: 'NewFollower', actorId: 'actor-1' })).toBe(
      '/(tabs)/(app-shell)/social-profile/actor-1',
    );
    expect(buildSocialPushRoute({ notificationType: 'NewFollower' })).toBeNull();
  });

  it('routes shared-list pushes to the invitations screen or the list', () => {
    expect(
      buildSocialPushRoute({ notificationType: 'WatchlistInvite', actorId: 'actor-1', watchlistId: 'list-1' }),
    ).toBe('/(tabs)/(app-shell)/watchlist/invitations');
    expect(
      buildSocialPushRoute({ notificationType: 'WatchlistItemAdded', actorId: 'actor-1', watchlistId: 'list-1' }),
    ).toBe('/(tabs)/(app-shell)/watchlist/list-1');
    expect(
      buildSocialPushRoute({ notificationType: 'WatchlistInviteAccepted', actorId: 'actor-1', watchlistId: ' ' }),
    ).toBe('/(tabs)/(app-shell)/social-profile/actor-1');
  });

  it('does not navigate when mark read fails', async () => {
    mockMarkNotificationRead.mockRejectedValueOnce(new Error('not found'));
    const navigate = jest.fn();

    await processNotificationResponse(
      createNotificationResponse({
        notificationId: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
      }),
      {
        isAuthenticated: true,
        navigate,
        invalidateNotifications: jest.fn(),
      },
    );

    expect(navigate).not.toHaveBeenCalled();
  });

  it('exposes pending response for post-auth processing', () => {
    const response = createNotificationResponse({
      notificationId: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
    });

    setPendingNotificationResponseForTests(response);
    expect(getPendingNotificationResponseForTests()).toBe(response);
  });
});
