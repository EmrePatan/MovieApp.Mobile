import type { TFunction } from 'i18next';
import { ApiError } from '@/api/errors';
import { socialNotificationText } from '@/features/notifications/utils/social-notification-copy';
import { buildSharedWatchlistRoute } from '@/features/notifications/utils/shared-watchlist-route';
import {
  buildWatchlistInvitationActionPath,
  buildWatchlistMemberPath,
  buildWatchlistMembersPath,
  buildWatchlistsIncludingSharedPath,
} from '@/features/watchlists/api/routes';
import type { WatchlistItemsResponse } from '@/features/watchlists/types';
import { mapWatchlistPageToLibraryItems } from '@/features/watchlists/utils/library-items';
import { sharedWatchlistInviteErrorMessage } from '@/features/watchlists/utils/shared-watchlist-errors';

const t = ((key: string) => key) as unknown as TFunction;

function page(items: WatchlistItemsResponse['items']): WatchlistItemsResponse {
  return {
    items,
    movies: [],
    tvShows: [],
    page: 1,
    pageSize: 20,
    totalCount: items.length,
    totalPages: 1,
    hasNextPage: false,
    hasPreviousPage: false,
  };
}

describe('shared watchlist routes', () => {
  it('builds member and invitation paths', () => {
    expect(buildWatchlistsIncludingSharedPath()).toBe('/api/watchlists?includeShared=true');
    expect(buildWatchlistMembersPath('list-1')).toBe('/api/watchlists/list-1/members');
    expect(buildWatchlistMemberPath('list-1', 'user-2')).toBe('/api/watchlists/list-1/members/user-2');
    expect(buildWatchlistInvitationActionPath('list-1', 'accept')).toBe(
      '/api/watchlists/invitations/list-1/accept',
    );
  });

  it('routes in-app notifications', () => {
    expect(buildSharedWatchlistRoute('WatchlistInvite', 'list-1')).toBe(
      '/(tabs)/(app-shell)/watchlist/invitations',
    );
    expect(buildSharedWatchlistRoute('WatchlistItemAdded', 'list-1')).toBe('/(tabs)/(app-shell)/watchlist/list-1');
    expect(buildSharedWatchlistRoute('NewFollower', null)).toBeNull();
  });
});

describe('shared watchlist notification copy', () => {
  it('has text for the three new types', () => {
    expect(socialNotificationText('WatchlistInvite', t)).toBe('sharedWatchlists.notificationInvite');
    expect(socialNotificationText('WatchlistInviteAccepted', t)).toBe(
      'sharedWatchlists.notificationInviteAccepted',
    );
    expect(socialNotificationText('WatchlistItemAdded', t)).toBe('sharedWatchlists.notificationItemAdded');
  });

  it('names the list when the notification carries its name', () => {
    const tWithName = ((key: string, options?: { name?: string }) =>
      options?.name ? `${key}:${options.name}` : key) as unknown as TFunction;
    expect(socialNotificationText('WatchlistInvite', tWithName, 'Weekend')).toBe(
      'sharedWatchlists.notificationInviteNamed:Weekend',
    );
    expect(socialNotificationText('WatchlistInviteAccepted', tWithName, 'Weekend')).toBe(
      'sharedWatchlists.notificationInviteAcceptedNamed:Weekend',
    );
    expect(socialNotificationText('WatchlistItemAdded', tWithName, '  Weekend ')).toBe(
      'sharedWatchlists.notificationItemAddedNamed:Weekend',
    );
    expect(socialNotificationText('WatchlistInvite', tWithName, '   ')).toBe(
      'sharedWatchlists.notificationInvite',
    );
  });
});

describe('shared watchlist library items', () => {
  const base = {
    contentType: 'movie' as const,
    id: 'm1',
    title: 'Movie',
    posterPath: null,
    releaseDate: null,
    firstAirDate: null,
    voteAverage: 7,
    createdAt: '2026-12-01T00:00:00Z',
  };

  it('keeps the old item shape when the server sends no adder', () => {
    const [item] = mapWatchlistPageToLibraryItems(page([base]));
    expect(item).not.toHaveProperty('addedBy');
  });

  it('carries the adder for shared lists', () => {
    const addedBy = { userId: 'u2', userName: 'ayse', displayName: 'Ayşe', avatarUrl: null, isHidden: false };
    const [item] = mapWatchlistPageToLibraryItems(page([{ ...base, addedBy }]));
    expect(item.addedBy).toEqual(addedBy);
  });
});

describe('invite error messages', () => {
  function apiError(status: number, code?: string) {
    return new ApiError({
      kind: status === 404 ? 'not_found' : 'conflict',
      status,
      responseBody: code ? { code } : null,
    });
  }

  it('maps server codes to user text', () => {
    expect(sharedWatchlistInviteErrorMessage(apiError(409, 'WatchlistFull'), t)).toBe('sharedWatchlists.errorFull');
    expect(sharedWatchlistInviteErrorMessage(apiError(409, 'WatchlistInviteRequiresFollower'), t)).toBe(
      'sharedWatchlists.errorNotFollower',
    );
    expect(sharedWatchlistInviteErrorMessage(apiError(404), t)).toBe('sharedWatchlists.errorCannotInvite');
    expect(sharedWatchlistInviteErrorMessage(new Error('boom'), t)).toBe('sharedWatchlists.errorGeneric');
  });
});
