import { fireEvent, render, screen } from '@testing-library/react-native';
import { ApiError } from '@/api/errors';
import { AwardFeedShare } from '@/features/award-league/components/AwardFeedShare';
import { buildFeedPreview } from '@/features/award-league/award-league-logic';
import { AwardPicksCard } from '@/features/social/components/AwardPicksCard';
import type { SocialFeedItem } from '@/features/social/types';
import { buildSocialFeedTimeline } from '@/features/social/utils/social-feed-presentation';
import { i18n } from '@/i18n';
import { awardFeedStrings } from '@/i18n/locales/award-feed';
import { initI18nForTests, t } from '../../i18n/i18n-test-utils';
import { category, detail, nominee } from '../award-league/award-league-fixtures';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));
const mockMutate = jest.fn();
let mockState: { data?: { activityId: string }; error?: unknown };
jest.mock('@tanstack/react-query', () => ({
  useQueryClient: () => ({ invalidateQueries: jest.fn(), removeQueries: jest.fn() }),
  useMutation: () => ({
    mutate: mockMutate,
    reset: jest.fn(),
    isPending: false,
    isError: Boolean(mockState.error),
    ...mockState,
  }),
}));
jest.mock('@/features/award-league/api/award-league-api', () => ({}));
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

const pick = (n: number) => ({
  categoryKey: `category-${n}`,
  categoryName: `Category ${n}`,
  nomineeName: `Nominee ${n}`,
  subtitle: null,
  posterPath: null,
  profilePath: null,
});

function post(overrides: Partial<SocialFeedItem> = {}): SocialFeedItem {
  return {
    id: 'a1',
    actorId: 'emre',
    userName: 'emre',
    displayName: 'Emre',
    avatarUrl: null,
    activityType: 'AwardPicks',
    createdAt: new Date().toISOString(),
    targetContentId: 'e1',
    targetContentType: 'AwardEvent',
    targetTitle: 'Golden Globes',
    targetSubtitle: null,
    posterPath: null,
    ratingScore: null,
    reviewExcerpt: null,
    likesCount: 0,
    commentsCount: 0,
    isLikedByMe: false,
    awardPicks: {
      eventSlug: 'golden-globes-2027',
      eventName: 'Golden Globes',
      totalPicks: 8,
      categoryCount: 14,
      picks: [pick(1), pick(2)],
    },
    ...overrides,
  };
}

const ballot = (picked: number) =>
  detail({
    categories: Array.from({ length: 8 }, (_, index) =>
      category(`c${index}`, [nominee(`n${index}`, { displayName: `Film ${index}` })], {
        myNomineeId: index < picked ? `n${index}` : null,
      }),
    ),
  });

describe('award picks post', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    mockState = {};
    await initI18nForTests('en');
  });

  it('is part of the home feed only with its payload', () => {
    expect(buildSocialFeedTimeline([post()])).toHaveLength(1);
    expect(buildSocialFeedTimeline([post({ awardPicks: null })])).toHaveLength(0);
  });

  it('previews the first six picked categories and counts them all', () => {
    const preview = buildFeedPreview(ballot(7));
    expect(preview.totalPicks).toBe(7);
    expect(preview.picks.map((item) => item.nomineeName)).toEqual(
      [0, 1, 2, 3, 4, 5].map((n) => `Film ${n}`),
    );
  });

  it('offers no share without a pick', () => {
    render(<AwardFeedShare detail={ballot(0)} />);
    expect(screen.queryByTestId('award-open-feed-share')).toBeNull();
  });

  it('posts only after the preview is confirmed', () => {
    render(<AwardFeedShare detail={ballot(2)} />);
    fireEvent.press(screen.getByTestId('award-open-feed-share'));
    expect(mockMutate).not.toHaveBeenCalled();
    expect(screen.getByText('Film 1')).toBeTruthy();
    fireEvent.press(screen.getByText(t('awardFeed.confirm')));
    expect(mockMutate).toHaveBeenCalledTimes(1);
  });

  it('links to the post once shared, and explains a failure', () => {
    mockState = { data: { activityId: 'a9' } };
    render(<AwardFeedShare detail={ballot(1)} />);
    fireEvent.press(screen.getByTestId('award-open-feed-share'));
    fireEvent.press(screen.getByText(t('awardFeed.view')));
    expect(mockPush).toHaveBeenCalledWith('/(tabs)/(app-shell)/social/a9');

    mockState = { error: new ApiError({ kind: 'network', status: null, message: 'x' }) };
    render(<AwardFeedShare detail={ballot(1)} />);
    fireEvent.press(screen.getByTestId('award-open-feed-share'));
    expect(screen.getByText(t('awardFeed.shareFailed'))).toBeTruthy();
  });

  it('lets the sharer delete and everyone else report', () => {
    const onReport = jest.fn();
    render(<AwardPicksCard item={post()} currentUserId="emre" onReport={onReport} />);
    expect(screen.getByText(t('awardFeed.more', { count: 6 }))).toBeTruthy();
    fireEvent.press(screen.getByLabelText(t('awardFeed.deletePost')));
    fireEvent.press(screen.getByText(t('awardFeed.deleteTitle')));
    expect(mockMutate).toHaveBeenCalledTimes(1);

    render(<AwardPicksCard item={post()} currentUserId="busra" onReport={onReport} />);
    fireEvent.press(screen.getByLabelText(t('social.report')));
    expect(onReport).toHaveBeenCalled();
    fireEvent.press(screen.getByLabelText(t('awardFeed.pickYours')));
    expect(mockPush).toHaveBeenCalledWith('/(tabs)/(app-shell)/awards/golden-globes-2027');
  });

  it('has every string in all seven languages', () => {
    for (const [language, strings] of Object.entries(awardFeedStrings)) {
      expect(Object.keys(strings)).toEqual(Object.keys(awardFeedStrings.en));
      expect(i18n.getResource(language, 'translation', 'awardFeed.share')).toBe(strings.share);
    }
  });
});
