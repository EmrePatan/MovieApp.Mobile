import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { isApiError } from '@/api/errors';
import { useAuth } from '@/auth/useAuth';
import { AppButton } from '@/components/buttons/AppButton';
import { AppText } from '@/components/common/AppText';
import { AppBottomSheet } from '@/components/layout/AppBottomSheet';
import { AwardPicksHero } from '@/features/social/components/AwardPicksHero';
import { socialQueryKeys } from '@/features/social/hooks/social-query-keys';
import { colors } from '@/theme/colors';
import { borderRadius, spacing } from '@/theme/spacing';
import { shareAwardPicksToFeed } from '../api/award-league-api';
import { buildFeedPreview } from '../award-league-logic';
import type { AwardEventDetail } from '../types';

/** "Share to feed" on an award event. Nothing is posted until the preview is confirmed. */
export function AwardFeedShare({ detail }: { detail: AwardEventDetail }) {
  const { t } = useTranslation();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [open, setOpen] = useState(false);

  const share = useMutation({
    // Same queue as the picks, so a pick still being saved is in the post.
    scope: { id: `award-pick:${detail.slug}` },
    mutationFn: () => shareAwardPicksToFeed(detail.slug),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: socialQueryKeys.all }),
  });
  const preview = buildFeedPreview(detail);
  if (preview.totalPicks === 0) return null;

  const activityId = share.data?.activityId;

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('awardFeed.share')}
        onPress={() => {
          share.reset();
          setOpen(true);
        }}
        style={styles.button}
        testID="award-open-feed-share"
      >
        <Ionicons name="newspaper-outline" size={18} color={colors.accent} />
        <AppText variant="bodySmall" style={styles.buttonText}>
          {t('awardFeed.share')}
        </AppText>
      </Pressable>

      <AppBottomSheet
        visible={open}
        onClose={() => setOpen(false)}
        title={t('awardFeed.confirmTitle')}
        testID="award-feed-share-sheet"
      >
        <View style={styles.sheet}>
          <AwardPicksHero sharerName={user?.displayName ?? ''} shared={preview} />
          <AppText variant="caption" muted center>
            {t('awardFeed.confirmMessage')}
          </AppText>
          {share.isError ? (
            <AppText variant="caption" center style={styles.error} accessibilityRole="alert">
              {t(
                isApiError(share.error) && share.error.kind === 'conflict'
                  ? 'awardFeed.noPicks'
                  : 'awardFeed.shareFailed',
              )}
            </AppText>
          ) : null}
          {activityId ? (
            <AppButton
              title={t('awardFeed.view')}
              onPress={() => {
                setOpen(false);
                router.push(`/(tabs)/(app-shell)/social/${activityId}`);
              }}
            />
          ) : (
            <AppButton
              title={t('awardFeed.confirm')}
              loading={share.isPending}
              disabled={share.isPending}
              onPress={() => share.mutate()}
            />
          )}
          <AppButton title={t('social.cancel')} variant="ghost" onPress={() => setOpen(false)} />
        </View>
      </AppBottomSheet>
    </>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    minHeight: 40,
    borderRadius: borderRadius.full,
    backgroundColor: colors.accentTint12,
  },
  buttonText: { color: colors.accent, fontWeight: '600' },
  sheet: { gap: spacing.sm, paddingBottom: spacing.md },
  error: { color: colors.error },
});
