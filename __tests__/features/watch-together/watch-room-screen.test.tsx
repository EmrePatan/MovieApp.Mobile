import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { Share } from 'react-native';
import { ApiError } from '@/api/errors';
import type { WatchRoom } from '@/features/watch-together/types';
import WatchRoomScreen from '../../../app/watch/[token]';
import { t } from '../../i18n/i18n-test-utils';

let mockAuthenticated = false;
let mockController: Record<string, unknown>;

const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  useLocalSearchParams: () => ({ token: 'tok' }),
  useRouter: () => ({ push: mockPush }),
}));
jest.mock('@/features/details/shared/navigation/open-catalog-detail-from-tab', () => ({
  openCatalogDetailFromTab: (...args: unknown[]) => mockPush(...args.slice(1)),
}));
jest.mock('@/auth/useAuth', () => ({ useAuth: () => ({ isAuthenticated: mockAuthenticated }) }));
jest.mock('@tanstack/react-query', () => ({
  useQuery: () => ({
    data: { providers: [{ providerId: 8, name: 'Netflix', logoPath: null, displayPriority: 0 }] },
  }),
}));
jest.mock('@/features/watch-together/useWatchRoom', () => ({ useWatchRoom: () => mockController }));
jest.mock('@/features/watch-together/watch-together-api', () => ({ watchTogetherApi: {} }));
jest.mock('@/config/app-web-url', () => ({ getAppWebBaseUrl: () => 'https://example.test' }));
jest.mock('@/components/layout/AppBottomSheet', () => ({
  AppBottomSheet: ({ visible, children }: { visible: boolean; children: unknown }) =>
    visible ? children : null,
}));
jest.mock('@/components/common/UserAvatar', () => ({ UserAvatar: () => null }));
jest.mock('@/features/social/components/SocialConfirmActionSheet', () => {
  const { Pressable, Text } = require('react-native');
  return {
    SocialConfirmActionSheet: (props: { visible: boolean; title: string; onConfirm: () => void }) =>
      props.visible ? (
        <Pressable accessibilityRole="button" onPress={props.onConfirm}>
          <Text>{props.title}</Text>
        </Pressable>
      ) : null,
  };
});
jest.mock('@/features/auth/useAuthFonts', () => ({ useAuthFonts: () => undefined }));
jest.mock('expo-image', () => ({ Image: () => null }));
jest.mock('expo-linear-gradient', () => ({ LinearGradient: () => null }));
const mockCaptureRef = jest.fn();
const mockShareAsync = jest.fn();
jest.mock('react-native-view-shot', () => ({
  captureRef: (...args: unknown[]) => mockCaptureRef(...args),
}));
jest.mock('expo-sharing', () => ({
  isAvailableAsync: () => Promise.resolve(true),
  shareAsync: (...args: unknown[]) => mockShareAsync(...args),
}));
jest.mock('@/features/details/shared/components/DetailBackButton', () => ({
  DetailBackButton: () => null,
}));
jest.mock('@/features/sharing/components/AnonymousShareCta', () => ({ AnonymousShareCta: () => null }));
jest.mock('@/features/watch-together/components/SwipeDeckCard', () => {
  const { Text } = require('react-native');
  return {
    SwipeDeckCard: ({ candidate }: { candidate: { title: string } }) => <Text>{candidate.title}</Text>,
  };
});

const join = jest.fn();
const removeParticipant = jest.fn();
let mockInviteUrl: string | null = null;
const castVote = jest.fn();
const start = jest.fn();

const film = (position: number) => ({
  position,
  movieId: `m${position}`,
  title: `Film ${position}`,
  year: 2020,
  posterUrl: null,
  voteAverage: 7,
  overview: null,
});

function show(room: Partial<WatchRoom> | undefined, error: unknown = null) {
  mockController = {
    query: { error, refetch: jest.fn() },
    room: room && {
      status: 'Lobby',
      region: 'TR',
      participantCount: 1,
      isFull: false,
      isMember: false,
      hostRoomId: null,
      hasPlatformFilter: false,
      participants: [],
      candidates: [],
      myVotes: [],
      matches: [],
      nearMatches: [],
      ...room,
    },
    inviteUrl: mockInviteUrl,
    pending: new Set<number>(),
    castVote,
    voteError: null,
    join: { mutate: join, isPending: false, error: null },
    leave: { mutate: jest.fn(), isPending: false },
    start: { mutate: start, isPending: false, error: null },
    removeParticipant: { mutate: removeParticipant },
  };
  return render(<WatchRoomScreen />);
}

describe('watch room screen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockAuthenticated = false;
    mockInviteUrl = null;
  });

  const lobby = () =>
    show({
      isMember: true,
      hostRoomId: 'r1',
      participantCount: 2,
      participants: [
        { id: 'p0', displayName: 'Emre', isHost: true, isYou: true, votedCount: 0 },
        { id: 'p1', displayName: 'Can', isHost: false, isYou: false, votedCount: 0 },
      ],
    });

  // Alert.alert does nothing on the web, so the confirmation has to be part of the screen.
  it('removes someone from the lobby only after an in-app confirmation', () => {
    lobby();

    fireEvent.press(
      screen.getByRole('button', { name: t('watchTogether.removeNamed', { name: 'Can' }) }),
    );
    expect(removeParticipant).not.toHaveBeenCalled();
    fireEvent.press(screen.getByText(t('watchTogether.removeNamed', { name: 'Can' })));

    expect(removeParticipant).toHaveBeenCalledWith({ roomId: 'r1', participantId: 'p1' });
  });

  it.each([
    ['shows the link to copy when there is no share sheet', 'Error', true],
    ['stays quiet when the person closes the share sheet', 'AbortError', false],
  ])('%s', async (_, errorName, linkShown) => {
    mockInviteUrl = 'https://example.test/watch/tok';
    const error = Object.assign(new Error('share'), { name: errorName });
    const share = jest.spyOn(Share, 'share').mockRejectedValue(error);
    lobby();

    fireEvent.press(screen.getByRole('button', { name: t('watchTogether.invite') }));

    await waitFor(() => expect(share).toHaveBeenCalled());
    await waitFor(() => expect(screen.queryByText(mockInviteUrl!) !== null).toBe(linkShown));
  });

  it('lets a guest join with a name and chosen platforms', () => {
    show({});

    fireEvent.press(screen.getByRole('button', { name: t('watchTogether.join') }));
    expect(join).not.toHaveBeenCalled();

    fireEvent.changeText(screen.getByTestId('watch-room-name'), '  Ada ');
    fireEvent.press(screen.getByRole('checkbox', { name: 'Netflix' }));
    fireEvent.press(screen.getByRole('button', { name: t('watchTogether.join') }));

    expect(join).toHaveBeenCalledWith({ displayName: 'Ada', providerIds: [8] });
  });

  it('lets the server fill in a signed-in user, with no name or platform fields', () => {
    mockAuthenticated = true;
    show({});

    expect(screen.queryByTestId('watch-room-name')).toBeNull();
    fireEvent.press(screen.getByRole('button', { name: t('watchTogether.join') }));

    expect(join).toHaveBeenCalledWith({});
  });

  it('keeps start disabled until a second person is in', () => {
    show({ isMember: true, hostRoomId: 'r1', participantCount: 1 });

    fireEvent.press(screen.getByRole('button', { name: t('watchTogether.start') }));

    expect(start).not.toHaveBeenCalled();
  });

  it('votes with the buttons as well as by swiping', () => {
    show({ status: 'Voting', isMember: true, candidates: [film(0), film(1)], myVotes: [{ position: 0, liked: true }] });

    expect(screen.getByText('Film 1')).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: t('watchTogether.like') }));

    expect(castVote).toHaveBeenCalledWith(1, true);
  });

  it('shows the closest picks when nothing matched', () => {
    show({
      status: 'Completed',
      isMember: true,
      participantCount: 3,
      candidates: [film(0), film(1)],
      nearMatches: [{ position: 1, likes: 2 }],
    });

    expect(screen.getByText(t('watchTogether.noMatch'))).toBeTruthy();
    expect(screen.getByText(t('watchTogether.likedBy', { likes: 2, total: 3 }))).toBeTruthy();
  });

  it('opens the tapped film with the region of the room', () => {
    show({ status: 'Completed', isMember: true, candidates: [film(0)], matches: [0] });

    fireEvent.press(screen.getByRole('button', { name: 'Film 0' }));

    expect(mockPush).toHaveBeenCalledWith('m0', 'movie', 'discover', { watchRegion: 'TR' });
  });

  const person = (displayName: string) => ({
    id: null,
    displayName,
    isHost: false,
    isYou: false,
    votedCount: 2,
  });

  const openShareSheet = () => {
    show({
      status: 'Completed',
      isMember: true,
      participantCount: 3,
      participants: [person('Emre'), person('Büşra'), person('Can')],
      candidates: [film(0), film(1)],
      matches: [1],
    });
    fireEvent.press(screen.getByRole('button', { name: t('watchTogether.shareResult') }));
  };

  const names = () => `Emre, Büşra ${t('watchTogether.listAnd')} Can`;

  it('shares who wants to watch the matched films, with links', () => {
    const share = jest.spyOn(Share, 'share').mockResolvedValue({ action: 'sharedAction' });
    openShareSheet();

    expect(screen.getByText(names())).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: t('watchTogether.shareLinks') }));

    const { message } = share.mock.calls[0][0] as { message: string };
    expect(message).toContain(t('watchTogether.shareHeadline', { names: names(), count: 1 }));
    expect(message).toContain('Film 1 (2020)');
    expect(message).toContain('https://example.test/movie/m1');
    expect(message).not.toContain('Film 0');
  });

  it('shows the message to copy when text cannot be shared', async () => {
    jest.spyOn(Share, 'share').mockRejectedValue(new Error('Share is not supported'));
    openShareSheet();

    fireEvent.press(screen.getByRole('button', { name: t('watchTogether.shareLinks') }));

    expect(await screen.findByText(/https:\/\/example\.test\/movie\/m1/)).toBeTruthy();
  });

  it('shares the card as an image', async () => {
    mockCaptureRef.mockResolvedValue('file:///card.png');
    openShareSheet();

    fireEvent.press(screen.getByRole('button', { name: t('watchTogether.shareImage') }));

    await waitFor(() =>
      expect(mockShareAsync).toHaveBeenCalledWith('file:///card.png', { mimeType: 'image/png' }),
    );
  });

  it('points to sharing with links when the image cannot be made', async () => {
    jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    mockCaptureRef.mockRejectedValue(new Error('no capture'));
    openShareSheet();

    fireEvent.press(screen.getByRole('button', { name: t('watchTogether.shareImage') }));

    expect(await screen.findByText(t('watchTogether.shareImageFailed'))).toBeTruthy();
  });

  // Matches are the finale: an older server that sends them early must not spoil it.
  it.each([
    ['while voting', 'Voting' as const, [] as { position: number; liked: boolean }[]],
    ['while waiting for the others', 'Voting' as const, [
      { position: 0, liked: true },
      { position: 1, liked: true },
    ]],
  ])('shows no match %s', (_, status, myVotes) => {
    show({ status, isMember: true, candidates: [film(0), film(1)], myVotes, matches: [1] });

    expect(screen.queryByText(t('watchTogether.matches'))).toBeNull();
    expect(screen.queryByRole('button', { name: t('watchTogether.shareResult') })).toBeNull();
  });

  it('has nothing to share when nothing matched', () => {
    show({ status: 'Completed', isMember: true, candidates: [film(0)] });

    expect(screen.queryByRole('button', { name: t('watchTogether.shareResult') })).toBeNull();
  });

  it('shows which film is on screen', () => {
    show({ status: 'Voting', isMember: true, candidates: [film(0), film(1)] });

    expect(screen.getByRole('progressbar').props.accessibilityValue).toEqual({
      min: 0,
      max: 2,
      now: 1,
    });
  });

  it('says the room is gone even when an older copy is cached', () => {
    show({ isMember: true }, new ApiError({ kind: 'not_found', status: 404 }));

    expect(screen.getByText(t('watchTogether.errors.gone'))).toBeTruthy();
    expect(screen.queryByRole('button', { name: t('watchTogether.leave') })).toBeNull();
  });
});
