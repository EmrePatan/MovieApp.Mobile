import { Pressable, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useTranslation } from 'react-i18next';
import { AppText } from '@/components/common/AppText';
import { authTypography } from '@/features/auth/auth-typography';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { REMOTE_IMAGE_CACHE_POLICY } from '@/utils/cached-image';
import { resolveImageUri } from '@/utils/image-url';

/** More posters than this would be too small to recognise; the rest are counted. */
const MAX_POSTERS = 3;
const GOLD_EDGE = 'rgba(236, 210, 150, 0.5)';

export interface PickedTogetherHeroFilm {
  movieId: string;
  title: string;
  posterPath: string | null;
}

interface PickedTogetherHeroProps {
  headline: string;
  films: PickedTogetherHeroFilm[];
  /** Left out for a preview, where the posters are not links. */
  onOpenFilm?: (film: PickedTogetherHeroFilm) => void;
}

/** The framed centre of a shared room result: a headline over a fan of posters. */
export function PickedTogetherHero({ headline, films, onOpenFilm }: PickedTogetherHeroProps) {
  const { t } = useTranslation();
  const shown = films.slice(0, MAX_POSTERS);
  const hidden = films.length - shown.length;
  const backdropUri = resolveImageUri(films[0]?.posterPath, 'w300');
  // The first match stands in the middle, in front of the other two.
  const ordered = shown.length === 3 ? [shown[1], shown[0], shown[2]] : shown;

  return (
    <View style={styles.frame}>
      {backdropUri ? (
        <Image
          source={{ uri: backdropUri }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          blurRadius={30}
          cachePolicy={REMOTE_IMAGE_CACHE_POLICY}
        />
      ) : null}
      <LinearGradient
        colors={['rgba(14,10,18,0.70)', 'rgba(12,10,16,0.86)', 'rgba(8,8,12,0.96)']}
        style={StyleSheet.absoluteFill}
      />

      <View style={styles.kickerRow}>
        <View style={styles.rule} />
        <AppText style={styles.kicker}>{t('pickedTogether.kicker')}</AppText>
        <View style={styles.rule} />
      </View>
      <AppText style={styles.headline}>{headline}</AppText>

      <View style={styles.fan}>
        {ordered.map((film) => {
          const posterUri = resolveImageUri(film.posterPath, 'w500');
          const isLead = film === shown[0] && shown.length !== 2;
          const index = ordered.indexOf(film);
          return (
            <Pressable
              key={film.movieId}
              accessibilityRole={onOpenFilm ? 'button' : 'image'}
              accessibilityLabel={
                onOpenFilm ? t('pickedTogether.openFilm', { title: film.title }) : film.title
              }
              disabled={!onOpenFilm}
              onPress={() => onOpenFilm?.(film)}
              style={({ pressed }) => [
                styles.poster,
                isLead ? styles.leadPoster : styles.sidePoster,
                !isLead && (index === 0 ? styles.tiltLeft : styles.tiltRight),
                pressed && styles.pressed,
              ]}
            >
              {posterUri ? (
                <Image
                  source={{ uri: posterUri }}
                  style={StyleSheet.absoluteFill}
                  contentFit="cover"
                  cachePolicy={REMOTE_IMAGE_CACHE_POLICY}
                />
              ) : (
                <AppText variant="caption" style={styles.posterTitle} numberOfLines={4}>
                  {film.title}
                </AppText>
              )}
            </Pressable>
          );
        })}
      </View>

      <AppText style={styles.titles} numberOfLines={2}>
        {shown.map((film) => film.title).join('  ·  ')}
        {hidden > 0 ? `  ${t('pickedTogether.more', { count: hidden })}` : ''}
      </AppText>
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
    backgroundColor: '#120E16',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.lg,
    gap: spacing.md,
  },
  kickerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  rule: { flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: GOLD_EDGE },
  kicker: {
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '700',
    letterSpacing: 1.8,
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
  fan: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: spacing.xs,
  },
  poster: {
    aspectRatio: 2 / 3,
    borderRadius: 14,
    overflow: 'hidden',
    justifyContent: 'center',
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: GOLD_EDGE,
  },
  leadPoster: { width: '38%', zIndex: 2, elevation: 6 },
  sidePoster: { width: '31%', marginHorizontal: -spacing.xs, zIndex: 1 },
  tiltLeft: { transform: [{ rotate: '-7deg' }] },
  tiltRight: { transform: [{ rotate: '7deg' }] },
  pressed: { opacity: 0.82 },
  posterTitle: { color: colors.textPrimary, textAlign: 'center', padding: spacing.xs },
  titles: {
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '600',
    textAlign: 'center',
    color: colors.textSecondary,
  },
});
