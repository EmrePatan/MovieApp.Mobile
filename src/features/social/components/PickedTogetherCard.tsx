import { memo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { isApiError } from '@/api/errors';
import { AppText } from '@/components/common/AppText';
import { UserAvatar } from '@/components/common/UserAvatar';
import { openCatalogDetailFromTab } from '@/features/details/shared/navigation/open-catalog-detail-from-tab';
import { formatNotificationRelativeTime } from '@/features/notifications/utils/format-notification-relative-time';
import { colors } from '@/theme/colors';
import { glass } from '@/theme/glass';
import { layout } from '@/theme/layout';
import { spacing } from '@/theme/spacing';
import {
  deleteWatchTogetherPost,
  getSocialActivity,
  removeMyWatchTogetherName,
} from '../api/social-api';
import { socialQueryKeys } from '../hooks/social-query-keys';
import { openSocialProfile } from '../navigation/open-social-profile';
import type { SocialFeedItem } from '../types';
import { buildPickedTogetherHeadline } from '../utils/build-picked-together-headline';
import { PickedTogetherHero } from './PickedTogetherHero';
import { SocialConfirmActionSheet } from './SocialConfirmActionSheet';
import { SocialFeedIconEngagement } from './SocialFeedIconEngagement';
import { socialFeedTheme } from './social-feed-theme';
import { socialUi } from './social-ui-tokens';

const AVATAR = 36;

async function canStillOpen(activityId: string): Promise<boolean> {
  try {
    await getSocialActivity(activityId);
    return true;
  } catch (error) {
    // Offline or a server error says nothing about access, so stay.
    return !(isApiError(error) && error.kind === 'not_found');
  }
}

export interface PickedTogetherCardProps {
  item: SocialFeedItem;
  currentUserId?: string;
  isLiking?: boolean;
  /** Without these two the card has no like and comment row, as on the comments screen. */
  onLike?: () => void;
  onComments?: () => void;
  onReport?: () => void;
  /** For a screen showing only this post: called once the viewer can no longer see it. */
  onGone?: () => void;
}

/** A room's matches in the feed. */
export const PickedTogetherCard = memo(function PickedTogetherCard({
  item,
  currentUserId,
  isLiking,
  onLike,
  onComments,
  onReport,
  onGone,
}: PickedTogetherCardProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [confirm, setConfirm] = useState<'delete' | 'remove-name' | null>(null);

  const change = useMutation({
    mutationFn: (kind: 'delete' | 'remove-name') =>
      kind === 'delete' ? deleteWatchTogetherPost(item.id) : removeMyWatchTogetherName(item.id),
    onSuccess: async (_result, kind) => {
      setConfirm(null);
      // Without their name, someone who does not follow a private sharer loses the post. A screen
      // showing only this post has to leave: a failed refetch would keep the old copy, name and all.
      if (onGone && (kind === 'delete' || !(await canStillOpen(item.id)))) {
        onGone();
        queryClient.removeQueries({ queryKey: [...socialQueryKeys.all, 'activity', item.id] });
      }
      void queryClient.invalidateQueries({ queryKey: socialQueryKeys.all });
    },
    onError: () => setConfirm(null),
  });

  const shared = item.watchTogether;
  if (!shared) return null;

  const isOwn = item.actorId === currentUserId;
  const headline = buildPickedTogetherHeadline(t, {
    sharerName: item.displayName,
    memberNames: shared.members.map((member) => member.displayName),
    participantCount: shared.participantCount,
    filmCount: shared.films.length,
  });
  const faces = [
    { userId: item.actorId, displayName: item.displayName, avatarUrl: item.avatarUrl },
    ...shared.members,
  ];
  // The sharer may delete, someone named may step out, everyone else may report.
  const menu = isOwn
    ? { label: t('pickedTogether.deletePost'), press: () => setConfirm('delete') }
    : shared.isViewerNamed
      ? { label: t('pickedTogether.removeName'), press: () => setConfirm('remove-name') }
      : onReport
        ? { label: t('social.report'), press: onReport }
        : null;

  return (
    <View style={styles.card} testID="picked-together-card">
      <View style={styles.header}>
        <View style={styles.faces}>
          {faces.map((face, index) => (
            <Pressable
              key={face.userId}
              accessibilityRole="button"
              accessibilityLabel={face.displayName}
              onPress={() => openSocialProfile(router, face.userId)}
              style={[styles.face, index > 0 && styles.overlap]}
            >
              <UserAvatar
                displayName={face.displayName}
                effectiveAvatarUrl={face.avatarUrl}
                size={AVATAR}
                textVariant="caption"
              />
            </Pressable>
          ))}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={item.displayName}
          onPress={() => openSocialProfile(router, item.actorId)}
          style={styles.identity}
        >
          <AppText numberOfLines={1} style={styles.name}>
            {item.displayName}
          </AppText>
          <AppText numberOfLines={1} style={styles.time}>
            {formatNotificationRelativeTime(item.createdAt)}
          </AppText>
        </Pressable>
        {menu ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={menu.label}
            onPress={menu.press}
            hitSlop={8}
            style={({ pressed }) => [styles.menu, pressed && socialUi.pressed]}
          >
            <Ionicons
              name={isOwn ? 'trash-outline' : shared.isViewerNamed ? 'eye-off-outline' : 'ellipsis-horizontal'}
              size={18}
              color={socialFeedTheme.textSecondary}
            />
          </Pressable>
        ) : null}
      </View>

      <PickedTogetherHero
        headline={headline}
        films={shared.films}
        onOpenFilm={(film) =>
          openCatalogDetailFromTab(router, film.movieId, 'movie', 'home', { queryClient })
        }
      />

      {change.isError ? (
        <AppText variant="caption" style={styles.error} accessibilityRole="alert">
          {t('pickedTogether.actionFailed')}
        </AppText>
      ) : null}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('pickedTogether.pickYours')}
        onPress={() => router.push('/(tabs)/(app-shell)/watch-together')}
        style={({ pressed }) => [styles.cta, pressed && socialUi.pressed]}
      >
        <Ionicons name="sparkles" size={16} color={colors.accentStrong} />
        <AppText style={styles.ctaText}>{t('pickedTogether.pickYours')}</AppText>
      </Pressable>

      {onComments ? (
        <View style={styles.engagement}>
          <SocialFeedIconEngagement
            likeLabel={t('social.like')}
            unlikeLabel={t('social.unlike')}
            commentLabel={t('social.commentsCount')}
            likesCount={item.likesCount}
            commentsCount={item.commentsCount}
            isLiked={item.isLikedByMe}
            isLiking={isLiking}
            likeDisabled={isOwn}
            onLike={isOwn ? undefined : onLike}
            onComments={onComments}
          />
        </View>
      ) : null}

      <SocialConfirmActionSheet
        visible={confirm !== null}
        title={t(confirm === 'remove-name' ? 'pickedTogether.removeNameTitle' : 'pickedTogether.deleteTitle')}
        message={t(
          confirm === 'remove-name'
            ? 'pickedTogether.removeNameMessage'
            : 'pickedTogether.deleteMessage',
        )}
        confirmLabel={t(
          confirm === 'remove-name' ? 'pickedTogether.removeName' : 'pickedTogether.deletePost',
        )}
        destructive
        confirmLoading={change.isPending}
        onClose={() => setConfirm(null)}
        onConfirm={() => {
          if (confirm && !change.isPending) change.mutate(confirm);
        }}
      />
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    marginHorizontal: layout.screenPaddingHorizontal,
    marginBottom: spacing.md,
    padding: spacing.md,
    borderRadius: 26,
    backgroundColor: glass.panel,
    borderWidth: 1,
    borderColor: glass.hairline,
    gap: spacing.sm,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  faces: { flexDirection: 'row' },
  face: {
    borderRadius: AVATAR / 2 + 2,
    borderWidth: 2,
    borderColor: socialFeedTheme.background,
  },
  overlap: { marginLeft: -12 },
  identity: { flex: 1, minWidth: 0, gap: 2 },
  name: { fontSize: 15, lineHeight: 20, fontWeight: '700', color: socialFeedTheme.textPrimary },
  time: { fontSize: 12, lineHeight: 16, color: socialFeedTheme.textMuted },
  menu: {
    width: layout.touchTarget,
    height: layout.touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: -spacing.sm,
  },
  error: { color: colors.error, textAlign: 'center' },
  cta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    minHeight: layout.touchTarget,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: glass.accentBorder,
    backgroundColor: colors.accentTint14,
  },
  ctaText: { fontSize: 15, lineHeight: 20, fontWeight: '700', color: colors.accentStrong },
  engagement: {
    paddingTop: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: glass.hairline,
  },
});
