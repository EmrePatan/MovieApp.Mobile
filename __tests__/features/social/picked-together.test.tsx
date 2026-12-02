import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { ApiError } from '@/api/errors';
import { PickedTogetherCard } from '@/features/social/components/PickedTogetherCard';
import type { SocialFeedItem } from '@/features/social/types';
import { buildPickedTogetherHeadline } from '@/features/social/utils/build-picked-together-headline';
import { buildSocialFeedTimeline } from '@/features/social/utils/social-feed-presentation';
import { socialNotificationText } from '@/features/notifications/utils/social-notification-copy';
import { RoomFeedShare } from '@/features/watch-together/components/RoomFeedShare';
import type { WatchRoom, WatchRoomPost } from '@/features/watch-together/types';
import { i18n } from '@/i18n';
import { initI18nForTests, t } from '../../i18n/i18n-test-utils';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));
const mockMutate = jest.fn();
let mockOnSuccess: (result: undefined, kind: string) => Promise<void>;
jest.mock('@tanstack/react-query', () => ({
  useQueryClient: () => ({ invalidateQueries: jest.fn(), removeQueries: jest.fn() }),
  useMutation: (options: { onSuccess: typeof mockOnSuccess }) => {
    mockOnSuccess = options.onSuccess;
    return { mutate: mockMutate, isPending: false };
  },
}));
const mockGetActivity = jest.fn();
jest.mock('@/features/social/api/social-api', () => ({
  getSocialActivity: (id: string) => mockGetActivity(id),
}));
jest.mock('@/features/details/shared/navigation/open-catalog-detail-from-tab', () => ({
  openCatalogDetailFromTab: (_router: unknown, id: string, type: string) => mockPush(id, type),
}));
jest.mock('@/auth/useAuth', () => ({ useAuth: () => ({ user: { displayName: 'Emre' } }) }));
jest.mock('@/features/auth/useAuthFonts', () => ({ useAuthFonts: () => undefined }));
jest.mock('expo-image', () => ({ Image: () => null }));
jest.mock('expo-linear-gradient', () => ({ LinearGradient: () => null }));
jest.mock('@/components/common/UserAvatar', () => ({ UserAvatar: () => null }));
jest.mock('@/components/layout/AppBottomSheet', () => ({
  AppBottomSheet: ({ visible, children }: { visible: boolean; children: unknown }) =>
    visible ? children : null,
}));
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
jest.mock('@/features/social/components/SocialFeedIconEngagement', () => ({
  SocialFeedIconEngagement: () => null,
}));

const film = (n: number) => ({ movieId: `m${n}`, title: `Film ${n}`, posterPath: null });

function post(overrides: Partial<SocialFeedItem> = {}): SocialFeedItem {
  return {
    id: 'a1',
    actorId: 'emre',
    userName: 'emre',
    displayName: 'Emre',
    avatarUrl: null,
    activityType: 'PickedTogether',
    createdAt: new Date().toISOString(),
    targetContentId: 'm1',
    targetContentType: 'Movie',
    targetTitle: 'Film 1',
    targetSubtitle: null,
    posterPath: null,
    ratingScore: null,
    reviewExcerpt: null,
    likesCount: 0,
    commentsCount: 0,
    isLikedByMe: false,
    watchTogether: {
      participantCount: 2,
      members: [{ userId: 'busra', userName: 'busra', displayName: 'Büşra', avatarUrl: null }],
      films: [film(1), film(2), film(3)],
      isViewerNamed: false,
    },
    ...overrides,
  };
}

describe('picked together', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    await initI18nForTests('en');
  });

  afterAll(() => initI18nForTests('en'));

  const headline = (memberNames: string[], participantCount: number, filmCount = 3) =>
    buildPickedTogetherHeadline(t, { sharerName: 'Emre', memberNames, participantCount, filmCount });

  it('names those who agreed and counts everyone else', async () => {
    await initI18nForTests('tr');
    expect(headline(['Büşra'], 2)).toBe('Emre ve Büşra birlikte izlemek için 3 film seçti');
    expect(headline([], 2, 1)).toBe('Emre ve 1 arkadaşı birlikte izlemek için 1 film seçti');
    expect(headline(['Büşra'], 4)).toBe(
      'Emre, Büşra ve 2 arkadaşı birlikte izlemek için 3 film seçti',
    );
    await initI18nForTests('en');
    expect(headline([], 2, 1)).toBe('Emre and 1 friend picked 1 film to watch together');
    expect(headline([], 4)).toBe('Emre and 3 friends picked 3 films to watch together');
  });

  it.each(['en', 'tr', 'es', 'de', 'fr', 'it', 'pt'] as const)(
    'fills every placeholder in %s',
    async (language) => {
      await initI18nForTests(language);
      const text = headline(['Büşra'], 3);
      expect(text).toContain('Büşra');
      expect(text).toContain('3');
      expect(text).not.toMatch(/\{\{|pickedTogether\./);
      expect(i18n.exists('pickedTogether.notification')).toBe(true);
    },
  );

  it('reaches the home timeline next to written reviews only', () => {
    const watched = post({ id: 'a2', activityType: 'WatchedMovie', watchTogether: null });
    expect(buildSocialFeedTimeline([post(), watched]).map((row) =>
      row.kind === 'activity' ? row.item.id : row.kind,
    )).toEqual(['a1']);
  });

  it('has its own notification text', () => {
    expect(socialNotificationText('PickedTogetherNamed', t)).toBe(t('pickedTogether.notification'));
  });

  it('opens a film, and a new room of the viewer’s own', () => {
    render(<PickedTogetherCard item={post()} currentUserId="someone" />);

    fireEvent.press(screen.getByRole('button', { name: t('pickedTogether.openFilm', { title: 'Film 2' }) }));
    expect(mockPush).toHaveBeenCalledWith('m2', 'movie');
    fireEvent.press(screen.getByRole('button', { name: t('pickedTogether.pickYours') }));
    expect(mockPush).toHaveBeenCalledWith('/(tabs)/(app-shell)/watch-together');
  });

  it('shows three posters and counts the rest', () => {
    const item = post();
    item.watchTogether!.films = [1, 2, 3, 4, 5].map(film);
    render(<PickedTogetherCard item={item} />);

    expect(screen.queryByText('Film 4')).toBeNull();
    expect(screen.getByText(/Film 1 · Film 2 · Film 3 \+2/)).toBeTruthy();
  });

  it.each([
    ['the sharer deletes', 'emre', false, 'pickedTogether.deletePost', 'pickedTogether.deleteTitle', 'delete'],
    ['someone named steps out', 'busra', true, 'pickedTogether.removeName', 'pickedTogether.removeNameTitle', 'remove-name'],
  ])('asks before %s', (_, viewer, isViewerNamed, label, title, kind) => {
    const item = post();
    item.watchTogether!.isViewerNamed = isViewerNamed;
    render(<PickedTogetherCard item={item} currentUserId={viewer} onReport={jest.fn()} />);

    expect(screen.queryByRole('button', { name: t('social.report') })).toBeNull();
    fireEvent.press(screen.getByRole('button', { name: t(label) }));
    expect(mockMutate).not.toHaveBeenCalled();
    fireEvent.press(screen.getByText(t(title)));
    expect(mockMutate).toHaveBeenCalledWith(kind);
  });

  it('lets anyone else report, with no way to delete', () => {
    const onReport = jest.fn();
    render(<PickedTogetherCard item={post()} currentUserId="someone" onReport={onReport} />);

    expect(screen.queryByRole('button', { name: t('pickedTogether.deletePost') })).toBeNull();
    expect(screen.queryByRole('button', { name: t('pickedTogether.removeName') })).toBeNull();
    fireEvent.press(screen.getByRole('button', { name: t('social.report') }));
    expect(onReport).toHaveBeenCalled();
  });

  it.each([
    ['after deleting', 'delete', null, 1],
    ['when removing the name closes the post to them', 'remove-name', new ApiError({ kind: 'not_found', status: 404 }), 1],
    ['not when they can still open it', 'remove-name', null, 0],
    ['not when the check could not be made', 'remove-name', new ApiError({ kind: 'network' }), 0],
  ])('leaves a single-post screen %s', async (_, kind, failure, calls) => {
    mockGetActivity.mockImplementation(() => (failure ? Promise.reject(failure) : Promise.resolve({})));
    const onGone = jest.fn();
    render(<PickedTogetherCard item={post()} currentUserId='busra' onGone={onGone} />);

    await mockOnSuccess(undefined, kind);

    expect(onGone).toHaveBeenCalledTimes(calls);
  });

  describe('result screen', () => {
    const sharePost = { mutate: jest.fn(), reset: jest.fn(), isPending: false, error: null };
    const setPostConsent = { mutate: jest.fn(), isPending: false, error: null, variables: undefined };
    const refetch = jest.fn();

    const show = (roomPost: Partial<WatchRoomPost> | null) => {
      const room = {
        participantCount: 3,
        post: roomPost && {
          showMyName: false,
          canShare: false,
          isShared: false,
          activityId: null,
          namedOthers: [],
          ...roomPost,
        },
      } as unknown as WatchRoom;
      return render(
        <RoomFeedShare
          room={room}
          controller={{ sharePost, setPostConsent, query: { refetch } } as never}
          films={[
            { position: 0, movieId: 'm1', title: 'Film 1', year: 2020, posterUrl: null, voteAverage: 7, overview: null },
          ]}
        />,
      );
    };

    it('shows nothing to a guest', () => {
      show(null);
      expect(screen.queryByRole('switch')).toBeNull();
      expect(screen.queryByRole('button', { name: t('pickedTogether.share') })).toBeNull();
    });

    it('keeps consent off until the person turns it on', () => {
      show({ canShare: true });
      const toggle = screen.getByRole('switch', { name: t('pickedTogether.showMyName') });
      expect(toggle.props.value).toBe(false);
      fireEvent(toggle, 'valueChange', true);
      expect(setPostConsent.mutate).toHaveBeenCalledWith(true);
      expect(sharePost.mutate).not.toHaveBeenCalled();
    });

    it('previews the post and shares only after confirmation', async () => {
      show({ canShare: true, namedOthers: ['Büşra'] });
      fireEvent.press(screen.getByRole('button', { name: t('pickedTogether.share') }));

      expect(sharePost.mutate).not.toHaveBeenCalled();
      expect(refetch).toHaveBeenCalled();
      expect(screen.getByText(headline(['Büşra'], 3, 1))).toBeTruthy();
      fireEvent.press(screen.getByRole('button', { name: t('pickedTogether.confirm') }));
      await waitFor(() => expect(sharePost.mutate).toHaveBeenCalledTimes(1));
    });

    it('links to the post once it exists', () => {
      show({ isShared: true, activityId: 'a9' });
      expect(screen.queryByRole('button', { name: t('pickedTogether.share') })).toBeNull();
      fireEvent.press(screen.getByRole('button', { name: t('pickedTogether.view') }));
      expect(mockPush).toHaveBeenCalledWith('/(tabs)/(app-shell)/social/a9');
    });

    it('only says so when the viewer cannot open it', () => {
      show({ isShared: true });
      expect(screen.getByText(t('pickedTogether.alreadyShared'))).toBeTruthy();
      expect(screen.queryByRole('button', { name: t('pickedTogether.view') })).toBeNull();
    });
  });
});
