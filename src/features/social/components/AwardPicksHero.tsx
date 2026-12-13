import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { AppText } from '@/components/common/AppText';
import { authTypography } from '@/features/auth/auth-typography';
import { awardCategoryLabel } from '@/features/award-league/award-league-logic';
import { colors } from '@/theme/colors';
import { borderRadius, spacing } from '@/theme/spacing';
import { REMOTE_IMAGE_CACHE_POLICY } from '@/utils/cached-image';
import { resolveImageUri } from '@/utils/image-url';
import type { SocialAwardPicks } from '../types';

const GOLD_EDGE = 'rgba(236, 210, 150, 0.5)';

interface AwardPicksHeroProps {
  sharerName: string;
  shared: Pick<SocialAwardPicks, 'eventName' | 'totalPicks' | 'picks'>;
}

/** The framed centre of shared award picks, used by the feed card and the confirm sheet. */
export function AwardPicksHero({ sharerName, shared }: AwardPicksHeroProps) {
  const { t } = useTranslation();
  const hidden = shared.totalPicks - shared.picks.length;

  return (
    <View style={styles.frame}>
      <LinearGradient colors={['#3A2A08', '#14100A', '#0A0A0F']} style={StyleSheet.absoluteFill} />
      <View style={styles.eventRow}>
        <Ionicons name="trophy" size={16} color={colors.accent} />
        <AppText style={styles.event} numberOfLines={1}>
          {shared.eventName}
        </AppText>
      </View>
      <AppText style={styles.headline}>{t('awardFeed.headline', { name: sharerName })}</AppText>

      {shared.picks.map((pick) => {
        // A person nominee shows their face, everything else its poster.
        const uri = resolveImageUri(pick.profilePath ?? pick.posterPath, 'w92');
        return (
          <View key={pick.categoryKey} style={styles.row}>
            <View style={styles.thumb}>
              {uri ? (
                <Image
                  source={{ uri }}
                  style={StyleSheet.absoluteFill}
                  contentFit="cover"
                  cachePolicy={REMOTE_IMAGE_CACHE_POLICY}
                />
              ) : (
                <Ionicons name="trophy-outline" size={16} color={colors.accent} />
              )}
            </View>
            <View style={styles.copy}>
              <AppText variant="caption" muted numberOfLines={1}>
                {awardCategoryLabel(t, { key: pick.categoryKey, name: pick.categoryName })}
              </AppText>
              <AppText style={styles.nominee} numberOfLines={1}>
                {pick.nomineeName}
              </AppText>
            </View>
          </View>
        );
      })}

      {hidden > 0 ? (
        <AppText variant="caption" muted center>
          {t('awardFeed.more', { count: hidden })}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    alignSelf: 'stretch',
    borderRadius: 22,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: GOLD_EDGE,
    padding: spacing.md,
    gap: spacing.sm,
  },
  eventRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs },
  event: {
    flexShrink: 1,
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '700',
    letterSpacing: 1.4,
    textTransform: 'uppercase',
    color: colors.accentStrong,
  },
  headline: {
    fontFamily: authTypography.wordmarkSemibold,
    fontSize: 20,
    lineHeight: 27,
    textAlign: 'center',
    color: colors.textPrimary,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  thumb: {
    width: 36,
    height: 48,
    borderRadius: borderRadius.sm,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceElevated,
  },
  copy: { flex: 1, minWidth: 0 },
  nominee: { fontSize: 15, lineHeight: 20, fontWeight: '700', color: colors.textPrimary },
});
