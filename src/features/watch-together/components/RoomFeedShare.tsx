import { useState } from 'react';
import { StyleSheet, Switch, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/auth/useAuth';
import { AppButton } from '@/components/buttons/AppButton';
import { AppText } from '@/components/common/AppText';
import { AppBottomSheet } from '@/components/layout/AppBottomSheet';
import { PickedTogetherHero } from '@/features/social/components/PickedTogetherHero';
import { buildPickedTogetherHeadline } from '@/features/social/utils/build-picked-together-headline';
import { colors } from '@/theme/colors';
import { glass } from '@/theme/glass';
import { borderRadius, spacing } from '@/theme/spacing';
import type { WatchRoom, WatchRoomCandidate } from '../types';
import { watchRoomErrorKey } from '../watch-room-logic';
import type { useWatchRoom } from '../useWatchRoom';

interface RoomFeedShareProps {
  room: WatchRoom;
  controller: ReturnType<typeof useWatchRoom>;
  films: WatchRoomCandidate[];
}

/**
 * The result screen's feed controls, for signed-in participants of a room with a match. Sharing is
 * never automatic, and each person decides for themselves whether the post names them.
 */
export function RoomFeedShare({ room, controller, films }: RoomFeedShareProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const { user } = useAuth();
  const [confirming, setConfirming] = useState(false);
  const post = room.post;
  if (!post || films.length === 0) return null;

  const { sharePost, setPostConsent } = controller;
  const error = sharePost.error ?? setPostConsent.error;
  const openPost = (activityId: string) => router.push(`/(tabs)/(app-shell)/social/${activityId}`);

  return (
    <View style={styles.wrap}>
      {post.canShare ? (
        <AppButton
          title={t('pickedTogether.share')}
          onPress={() => {
            sharePost.reset();
            // The names in the preview come from the server, so ask again before showing them.
            void controller.query.refetch();
            setConfirming(true);
          }}
        />
      ) : null}
      {post.activityId ? (
        <AppButton title={t('pickedTogether.view')} onPress={() => openPost(post.activityId!)} />
      ) : post.isShared ? (
        <AppText variant="bodySmall" muted center>
          {t('pickedTogether.alreadyShared')}
        </AppText>
      ) : null}

      <View style={styles.consent}>
        <View style={styles.consentCopy}>
          <AppText variant="body">{t('pickedTogether.showMyName')}</AppText>
          <AppText variant="caption" muted>
            {t('pickedTogether.showMyNameHint')}
          </AppText>
        </View>
        <Switch
          accessibilityLabel={t('pickedTogether.showMyName')}
          value={setPostConsent.isPending ? setPostConsent.variables : post.showMyName}
          disabled={setPostConsent.isPending}
          onValueChange={(value) => setPostConsent.mutate(value)}
          trackColor={{ false: colors.border, true: colors.accent }}
        />
      </View>

      {error ? (
        <AppText variant="caption" muted accessibilityRole="alert">
          {t(`watchTogether.errors.${watchRoomErrorKey(error)}`)}
        </AppText>
      ) : null}

      <AppBottomSheet
        visible={confirming}
        onClose={() => setConfirming(false)}
        title={t('pickedTogether.confirmTitle')}
        testID="picked-together-confirm-sheet"
      >
        <View style={styles.sheet}>
          <PickedTogetherHero
            headline={buildPickedTogetherHeadline(t, {
              sharerName: user?.displayName ?? '',
              memberNames: post.namedOthers,
              participantCount: room.participantCount,
              filmCount: films.length,
            })}
            films={films.map((film) => ({
              movieId: film.movieId,
              title: film.title,
              posterPath: film.posterUrl,
            }))}
          />
          <AppText variant="caption" muted center>
            {t('pickedTogether.confirmMessage')}
          </AppText>
          <AppButton
            title={t('pickedTogether.confirm')}
            loading={sharePost.isPending}
            disabled={sharePost.isPending || !post.canShare}
            onPress={() =>
              sharePost.mutate(undefined, {
                // A failure is explained under the buttons, so the sheet closes either way.
                onSettled: () => setConfirming(false),
              })
            }
          />
          <AppButton
            title={t('social.cancel')}
            variant="ghost"
            onPress={() => setConfirming(false)}
          />
        </View>
      </AppBottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignSelf: 'stretch', gap: spacing.sm },
  consent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: borderRadius.lg,
    backgroundColor: glass.panel,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: glass.hairline,
  },
  consentCopy: { flex: 1, gap: 2 },
  sheet: { gap: spacing.sm, paddingBottom: spacing.md },
});
