import AsyncStorage from '@react-native-async-storage/async-storage';
import { ApiError } from '@/api/errors';
import { redirectSystemPath } from '../../../app/+native-intent';
import { isAnonymousShareRoute } from '@/auth/auth-route-policy';
import {
  peekPendingAnonymousShareDeepLinkPath,
  resetPendingAnonymousShareDeepLinkForTests,
} from '@/auth/pending-anonymous-share-deep-link';
import { resolveWatchRoomDeepLinkRouterPath } from '@/auth/watch-room-deep-link';
import { resolveSwipe } from '@/features/watch-together/components/resolve-swipe';
import type { WatchRoom } from '@/features/watch-together/types';
import {
  nextCandidate,
  resolveWatchRoomView,
  shouldRetryVote,
  watchRoomErrorKey,
  watchRoomPollInterval,
} from '@/features/watch-together/watch-room-logic';
import {
  getOrCreateWatchRoom,
  listStoredWatchRooms,
  saveWatchRoom,
} from '@/features/watch-together/watch-room-storage';

let mockUuid = 0;
jest.mock('expo-modules-core', () => ({
  uuid: { v4: () => `00000000-0000-4000-8000-${String(++mockUuid).padStart(12, '0')}` },
}));

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const TOKEN = 'Ab3_-'.repeat(9).slice(0, 43);

const room = (overrides: Partial<WatchRoom> = {}): WatchRoom => ({
  status: 'Voting',
  region: 'TR',
  expiresAtUtc: '2026-12-02T00:00:00Z',
  participantCount: 2,
  isFull: false,
  isMember: true,
  hostRoomId: null,
  hasPlatformFilter: true,
  participants: [],
  candidates: [0, 1].map((position) => ({
    position,
    movieId: `m${position}`,
    title: `Film ${position}`,
    year: 2020,
    posterUrl: null,
    voteAverage: 7,
    overview: null,
  })),
  myVotes: [],
  matches: [],
  nearMatches: [],
  ...overrides,
});

describe('watch room links', () => {
  beforeEach(() => resetPendingAnonymousShareDeepLinkForTests());

  it.each([
    `https://moviecaveapp.com/watch/${TOKEN}`,
    `https://open.moviecaveapp.com/watch/${TOKEN}/?utm=1`,
    `movieapp://watch/${TOKEN}`,
    `/watch/${TOKEN}`,
  ])('opens the room for %s', (link) => {
    expect(resolveWatchRoomDeepLinkRouterPath(link)).toBe(`/watch/${TOKEN}`);
  });

  it.each([
    `https://moviecaveapp.com/watchlist/${TOKEN}`,
    'https://moviecaveapp.com/watch/short',
    `https://moviecaveapp.com/watch/${TOKEN}/extra`,
    `movieapp://watch/${TOKEN}%2F..`,
    'movieapp://watch-together',
    '',
  ])('ignores %s', (link) => {
    expect(resolveWatchRoomDeepLinkRouterPath(link)).toBeNull();
  });

  it('keeps a cold-start invite for a guest instead of losing it to the login wall', () => {
    const path = redirectSystemPath({ path: `movieapp://watch/${TOKEN}`, initial: true });

    expect(path).toBe(`/watch/${TOKEN}`);
    expect(peekPendingAnonymousShareDeepLinkPath()).toBe(`/watch/${TOKEN}`);
    expect(isAnonymousShareRoute(['watch', '[token]'])).toBe(true);
    expect(isAnonymousShareRoute(['(tabs)', '(app-shell)', 'watch-together'])).toBe(false);
  });
});

describe('watch room state', () => {
  const none = new Set<number>();

  it('picks the screen from membership, status and remaining cards', () => {
    expect(resolveWatchRoomView(room({ isMember: false, status: 'Lobby' }), none)).toBe('join');
    expect(resolveWatchRoomView(room({ isMember: false, status: 'Lobby', isFull: true }), none)).toBe('full');
    expect(resolveWatchRoomView(room({ isMember: false }), none)).toBe('closed');
    expect(resolveWatchRoomView(room({ status: 'Lobby' }), none)).toBe('lobby');
    expect(resolveWatchRoomView(room(), none)).toBe('vote');
    expect(resolveWatchRoomView(room(), new Set([0, 1]))).toBe('waiting');
    expect(resolveWatchRoomView(room({ status: 'Completed' }), none)).toBe('results');
  });

  it('skips films that are voted or still being sent', () => {
    const voted = room({ myVotes: [{ position: 0, liked: true }] });

    expect(nextCandidate(voted, none)?.position).toBe(1);
    expect(nextCandidate(voted, new Set([1]))).toBeNull();
  });

  it('polls only while the screen is active and the room is unfinished', () => {
    expect(watchRoomPollInterval(room(), true)).toBe(3000);
    expect(watchRoomPollInterval(undefined, true)).toBe(3000);
    expect(watchRoomPollInterval(room(), false)).toBe(false);
    expect(watchRoomPollInterval(room({ status: 'Completed' }), true)).toBe(false);
  });

  it('maps API errors and retries only transient vote failures', () => {
    const full = new ApiError({ kind: 'conflict', status: 409, responseBody: { code: 'watch_room_full' } });

    expect(watchRoomErrorKey(full)).toBe('watch_room_full');
    expect(watchRoomErrorKey(new ApiError({ kind: 'not_found', status: 404 }))).toBe('gone');
    expect(watchRoomErrorKey(new ApiError({ kind: 'rate_limited', status: 429 }))).toBe('busy');
    expect(watchRoomErrorKey(new Error('x'))).toBe('generic');
    expect(shouldRetryVote(0, new ApiError({ kind: 'network' }))).toBe(true);
    expect(shouldRetryVote(4, new ApiError({ kind: 'network' }))).toBe(false);
    expect(shouldRetryVote(0, full)).toBe(false);
  });

  it('counts a swipe only past the threshold', () => {
    expect([resolveSwipe(120), resolveSwipe(-120), resolveSwipe(89), resolveSwipe(-40)]).toEqual([
      true,
      false,
      null,
      null,
    ]);
  });
});

describe('watch room storage', () => {
  beforeEach(() => AsyncStorage.clear());

  it('gives one key per room, even when asked twice at once', async () => {
    const [first, second] = await Promise.all([getOrCreateWatchRoom(TOKEN), getOrCreateWatchRoom(TOKEN)]);

    expect(first.participantKey).toBe(second.participantKey);
    expect(first.participantKey).toMatch(/^[a-f0-9]{64}$/);
    expect(await listStoredWatchRooms()).toHaveLength(1);
  });

  it('keeps every room when several are saved at once and drops stale ones', async () => {
    await AsyncStorage.setItem(
      'watch-together.rooms.v1',
      JSON.stringify([{ token: 'old', participantKey: 'k', savedAt: 0 }]),
    );

    await Promise.all(['a', 'b', 'c'].map((token) => saveWatchRoom({ token, participantKey: token })));

    expect((await listStoredWatchRooms()).map((item) => item.token).sort()).toEqual(['a', 'b', 'c']);
  });

  it('recovers from unreadable stored data', async () => {
    await AsyncStorage.setItem('watch-together.rooms.v1', '{not json');

    await expect(getOrCreateWatchRoom(TOKEN)).resolves.toMatchObject({ token: TOKEN });
  });
});
