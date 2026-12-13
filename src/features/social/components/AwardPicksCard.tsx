import { memo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { AppText } from '@/components/common/AppText';
import { UserAvatar } from '@/components/common/UserAvatar';
import { deleteAwardFeedPost } from '@/features/award-league/api/award-league-api';
import { formatNotificationRelativeTime } from '@/features/notifications/utils/format-notification-relative-time';
import { colors } from '@/theme/colors';
import { glass } from '@/theme/glass';
import { layout } from '@/theme/layout';
import { spacing } from '@/theme/spacing';
import { socialQueryKeys } from '../hooks/social-query-keys';
import { openSocialProfile } from '../navigation/open-social-profile';
import type { SocialFeedItem } from '../types';
import { AwardPicksHero } from './AwardPicksHero';
import { SocialConfirmActionSheet } from './SocialConfirmActionSheet';
import { SocialFeedIconEngagement } from './SocialFeedIconEngagement';
import { socialFeedTheme } from './social-feed-theme';
import { socialUi } from './social-ui-tokens';

export interface AwardPicksCardProps {
  item: SocialFeedItem;
  currentUserId?: string;
  isLiking?: boolean;
  /** Without these two the card has no like and comment row, as on the comments screen. */
  onLike?: () => void;
  onComments?: () => void;
  onReport?: () => void;
  /** For a screen showing only this post: called once it is deleted. */
  onGone?: () => void;
}

/** A member's award predictions in the feed. */
export const AwardPicksCard = memo(function AwardPicksCard({
  item,
  currentUserId,
  isLiking,
  onLike,
  onComments,
  onReport,
  onGone,
}: AwardPicksCardProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [confirming, setConfirming] = useState(false);

  const remove = useMutation({
    mutationFn: () => deleteAwardFeedPost(item.id),
    onSuccess: () => {
      setConfirming(false);
      if (onGone) {
        onGone();
        queryClient.removeQueries({ queryKey: [...socialQueryKeys.all, 'activity', item.id] });
      }
      void queryClient.invalidateQueries({ queryKey: socialQueryKeys.all });
    },
    onError: () => setConfirming(false),
  });

  const shared = item.awardPicks;
  if (!shared) return null;

  const isOwn = item.actorId === currentUserId;
  const menu = isOwn
    ? { label: t('awardFeed.deletePost'), icon: 'trash-outline' as const, press: () => setConfirming(true) }
    : onReport
      ? { label: t('social.report'), icon: 'ellipsis-horizontal' as const, press: onReport }
      : null;

  return (
    <View style={styles.card} testID="award-picks-feed-card">
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={item.displayName}
          onPress={() => openSocialProfile(router, item.actorId)}
          style={styles.identity}
        >
          <UserAvatar
            displayName={item.displayName}
            effectiveAvatarUrl={item.avatarUrl}
            size={36}
            textVariant="caption"
          />
          <View style={styles.identityCopy}>
            <AppText numberOfLines={1} style={styles.name}>
              {item.displayName}
            </AppText>
            <AppText numberOfLines={1} style={styles.time}>
              {formatNotificationRelativeTime(item.createdAt)}
            </AppText>
          </View>
        </Pressable>
        {menu ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={menu.label}
            onPress={menu.press}
            hitSlop={8}
            style={({ pressed }) => [styles.menu, pressed && socialUi.pressed]}
          >
            <Ionicons name={menu.icon} size={18} color={socialFeedTheme.textSecondary} />
          </Pressable>
        ) : null}
      </View>

      <AwardPicksHero sharerName={item.displayName} shared={shared} />

      {remove.isError ? (
        <AppText variant="caption" style={styles.error} accessibilityRole="alert">
          {t('awardFeed.actionFailed')}
        </AppText>
      ) : null}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('awardFeed.pickYours')}
        onPress={() => router.push(`/(tabs)/(app-shell)/awards/${shared.eventSlug}`)}
        style={({ pressed }) => [styles.cta, pressed && socialUi.pressed]}
      >
        <Ionicons name="trophy" size={16} color={colors.accentStrong} />
        <AppText style={styles.ctaText}>{t('awardFeed.pickYours')}</AppText>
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
        visible={confirming}
        title={t('awardFeed.deleteTitle')}
        message={t('awardFeed.deleteMessage')}
        confirmLabel={t('awardFeed.deletePost')}
        destructive
        confirmLoading={remove.isPending}
        onClose={() => setConfirming(false)}
        onConfirm={() => {
          if (!remove.isPending) remove.mutate();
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
  identity: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  identityCopy: { flex: 1, minWidth: 0, gap: 2 },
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
