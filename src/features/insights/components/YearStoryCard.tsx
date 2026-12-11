import { StyleSheet, View, type TextStyle } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useTranslation } from 'react-i18next';
import { AppText } from '@/components/common/AppText';
import { authTypography } from '@/features/auth/auth-typography';
import { buildAppDownloadUrl, formatAppDownloadAddress } from '@/features/sharing/app-download-link';
import { AppDownloadQr } from '@/features/sharing/components/AppDownloadQr';
import { translateGenreName } from '@/i18n/catalog-labels';
import { getUiFormatLocaleTag } from '@/i18n';
import { colors } from '@/theme/colors';
import { resolveImageUri } from '@/utils/image-url';
import { toUpperForLocale } from '@/utils/uppercase';
import type { InsightsV3Response } from '../types';
import {
  formatMonthLongName,
  formatMovieDnaDisplayTitle,
  formatWatchTimeBreakdown,
} from '../utils/insights-format';
import type { WatchGoal } from '@/features/watch-goals/watch-goals';
import { computeGoalPace } from '@/features/watch-goals/pace';
import { paceText } from '@/features/watch-goals/components/WatchGoalCard';
import { isTimeBasedStoryCard, type YearStoryCardKind } from '../utils/year-story';

/** Card width the type sizes below are drawn for; other widths scale from it. */
export const YEAR_STORY_BASE_WIDTH = 300;

interface YearStoryCardProps {
  kind: YearStoryCardKind;
  insights: InsightsV3Response;
  year: number;
  width: number;
  coverPath?: string | null;
  goal?: WatchGoal | null;
}

/**
 * One 9:16 story frame. It is captured to an image, so every size follows the card width and the
 * system font scale is ignored: the picture must look the same on every phone.
 */
export function YearStoryCard({ kind, insights, year, width, coverPath, goal }: YearStoryCardProps) {
  const { t } = useTranslation();
  const story = insights.yourYear.story;
  const scale = width / YEAR_STORY_BASE_WIDTH;
  const size = (fontSize: number): TextStyle => ({
    fontSize: fontSize * scale,
    lineHeight: Math.round(fontSize * scale * 1.25),
  });

  if (!story) {
    return null;
  }

  const outlier = story.ratingOutlier;
  const posterUri = resolveImageUri(
    kind === 'outlier' ? outlier?.posterPath : coverPath,
    'w500',
  );
  const number = (value: number) => value.toLocaleString(getUiFormatLocaleTag());
  const dnaTitle = formatMovieDnaDisplayTitle(insights.movieDna);
  const hours = Math.floor(story.datedMinutes / 60);
  const peak = insights.yourYear.peakMonth;
  const monthMax = Math.max(1, ...insights.yourYear.months.map((month) => month.total));

  const text = (
    value: string,
    fontSize: number,
    style: TextStyle | TextStyle[] = styles.body,
    lines?: number,
  ) => (
    <AppText
      allowFontScaling={false}
      style={[style, size(fontSize)]}
      numberOfLines={lines}
    >
      {style === styles.kicker ? toUpperForLocale(value, getUiFormatLocaleTag()) : value}
    </AppText>
  );

  const stat = (value: string, label: string, key: string) => (
    <View key={key} style={{ alignItems: 'center', gap: 2 * scale }}>
      {text(value, 34, styles.display, 1)}
      {text(label, 11, styles.label, 2)}
    </View>
  );

  const body = () => {
    switch (kind) {
      case 'cover':
        return (
          <>
            {text(t('insights.story.cover.kicker'), 13, styles.kicker)}
            {text(String(year), 76, styles.hero, 1)}
            <View style={{ gap: 14 * scale, alignItems: 'center' }}>
              {story.datedMovies > 0
                ? stat(
                    number(story.datedMovies),
                    t('insights.story.moviesLabel', { count: story.datedMovies }),
                    'movies',
                  )
                : null}
              {story.datedEpisodes > 0
                ? stat(
                    number(story.datedEpisodes),
                    t('insights.story.episodesLabel', { count: story.datedEpisodes }),
                    'episodes',
                  )
                : null}
              {stat(
                number(insights.yourYear.activeDays),
                t('insights.story.activeDaysLabel', { count: insights.yourYear.activeDays }),
                'days',
              )}
            </View>
          </>
        );
      case 'dna':
        return (
          <>
            {text(t('insights.story.dna.kicker'), 13, styles.kicker)}
            {text(dnaTitle, 40, styles.hero, 3)}
            <View style={{ alignSelf: 'stretch', gap: 10 * scale }}>
              {insights.movieDna.topGenres.slice(0, 3).map((genre) => (
                <View key={genre.genreId} style={{ gap: 4 * scale }}>
                  <View style={styles.genreLine}>
                    {text(translateGenreName(genre.name), 13, styles.body, 1)}
                    {text(`${Math.round(genre.sharePercent)}%`, 13, styles.accent)}
                  </View>
                  <View style={[styles.track, { height: 5 * scale }]}>
                    <View
                      style={[
                        styles.fill,
                        { width: `${Math.min(100, Math.max(2, genre.sharePercent))}%` },
                      ]}
                    />
                  </View>
                </View>
              ))}
            </View>
            {text(t('insights.story.dna.scope'), 11, styles.label)}
          </>
        );
      case 'hours':
        return (
          <>
            {text(t('insights.story.hours.kicker', { year }), 13, styles.kicker)}
            {text(number(hours), 84, styles.hero, 1)}
            {text(t('insights.story.hoursLabel', { count: hours }), 20, styles.accent)}
            {text(formatWatchTimeBreakdown(story.datedMinutes), 15, styles.body, 2)}
            {text(t('insights.story.hours.estimate'), 11, styles.label, 3)}
          </>
        );
      case 'goal': {
        if (!goal?.goal) {
          return null;
        }

        const goalPace = computeGoalPace(goal.goal.movieTarget, goal.progress.moviesWatched, year, new Date());
        return (
          <>
            {text(t('watchGoals.storyKicker', { year }), 13, styles.kicker)}
            {text(number(goal.progress.moviesWatched), 84, styles.hero, 1)}
            {text(t('watchGoals.progressFilms', { watched: goal.progress.moviesWatched, target: goal.goal.movieTarget }), 20, styles.accent, 2)}
            {text(paceText(t, goalPace, goal.progress.moviesWatched, goal.goal.movieTarget), 15, styles.body, 2)}
          </>
        );
      }
      case 'month':
        return peak ? (
          <>
            {text(t('insights.story.month.kicker', { year }), 13, styles.kicker)}
            {text(formatMonthLongName(peak.month), 44, styles.hero, 1)}
            {text(t('insights.story.watches', { count: peak.total }), 18, styles.accent)}
            <View style={[styles.bars, { height: 120 * scale, gap: 4 * scale }]}>
              {insights.yourYear.months.map((month) => (
                <View key={month.month} style={styles.barSlot}>
                  <View
                    style={[
                      styles.bar,
                      month.month === peak.month && styles.barPeak,
                      { height: Math.max(3, (month.total / monthMax) * 120 * scale) },
                    ]}
                  />
                </View>
              ))}
            </View>
          </>
        ) : null;
      case 'streak': {
        const longest = insights.yourRecords.longestStreakDays ?? 0;
        const current = insights.streaks?.currentWatchStreakDays ?? 0;
        const bestWeek = insights.yourRecords.bestMovieWeek?.count ?? 0;
        return (
          <>
            {text(t('insights.story.streak.kicker'), 13, styles.kicker)}
            {text(number(longest), 84, styles.hero, 1)}
            {text(t('insights.story.streak.unit', { count: longest }), 20, styles.accent, 2)}
            <View style={{ gap: 8 * scale, alignItems: 'center' }}>
              {current >= 2
                ? text(t('insights.story.streak.current', { count: current }), 15, styles.body, 2)
                : null}
              {bestWeek >= 2
                ? text(t('insights.story.streak.bestWeek', { count: bestWeek }), 15, styles.body, 2)
                : null}
            </View>
            {text(t('insights.story.dna.scope'), 11, styles.label, 2)}
          </>
        );
      }
      case 'ratings': {
        const ratings = insights.yourRatings;
        const oneDecimal = (value: number) =>
          value.toLocaleString(getUiFormatLocaleTag(), {
            minimumFractionDigits: 1,
            maximumFractionDigits: 1,
          });
        const averageLabel = oneDecimal(ratings.averageStars ?? 0);
        const loved = ratings.highestRatedGenre;
        // A lone rated genre is both the best and the worst; say it once.
        const toughest =
          ratings.lowestRatedGenre && ratings.lowestRatedGenre.genreId !== loved?.genreId
            ? ratings.lowestRatedGenre
            : null;
        const countByStars = new Map(ratings.distribution.map((item) => [item.stars, item.count]));
        const distribution = [1, 2, 3, 4, 5].map((stars) => ({
          stars,
          count: countByStars.get(stars) ?? 0,
        }));
        const distributionMax = Math.max(1, ...distribution.map((item) => item.count));
        const genreRow = (label: string, genre: { name: string; averageStars: number }) => (
          <View key={label} style={{ gap: 3 * scale }}>
            {text(label, 11, [styles.label, styles.alignStart], 1)}
            <View style={styles.genreLine}>
              {text(translateGenreName(genre.name), 14, styles.body, 1)}
              {text(`★ ${oneDecimal(genre.averageStars)}`, 14, styles.accent)}
            </View>
          </View>
        );
        return (
          <>
            {text(t('insights.story.ratings.kicker'), 13, styles.kicker)}
            {text(`★ ${averageLabel}`, 72, styles.hero, 1)}
            {text(t('insights.story.ratings.average'), 18, styles.accent, 2)}
            {text(t('insights.story.ratings.basedOn', { count: ratings.count }), 12, styles.label, 1)}
            <View style={[styles.bars, { height: 64 * scale, gap: 6 * scale }]}>
              {distribution.map((item) => (
                <View key={item.stars} style={styles.barSlot}>
                  <View
                    style={[
                      styles.bar,
                      item.count === distributionMax && styles.barPeak,
                      { height: Math.max(3, (item.count / distributionMax) * 64 * scale) },
                    ]}
                  />
                </View>
              ))}
            </View>
            <View style={{ alignSelf: 'stretch', gap: 10 * scale }}>
              {loved ? genreRow(t('insights.story.ratings.loved'), loved) : null}
              {toughest ? genreRow(t('insights.story.ratings.toughest'), toughest) : null}
            </View>
            {text(t('insights.story.dna.scope'), 11, styles.label, 2)}
          </>
        );
      }
      case 'outlier':
        return outlier ? (
          <>
            {text(t('insights.story.outlier.kicker', { year }), 13, styles.kicker)}
            {text(outlier.title, 30, styles.hero, 3)}
            {outlier.year ? text(String(outlier.year), 13, styles.label) : null}
            {text(
              outlier.score > outlier.communityAverage
                ? t('insights.story.outlier.higher')
                : t('insights.story.outlier.lower'),
              16,
              styles.body,
              3,
            )}
            <View style={styles.versus}>
              {stat(`★ ${(outlier.score / 2).toFixed(1)}`, t('insights.story.outlier.mine'), 'mine')}
              {stat(
                `★ ${(outlier.communityAverage / 2).toFixed(1)}`,
                t('insights.story.outlier.average'),
                'average',
              )}
            </View>
          </>
        ) : null;
      case 'summary':
        return (
          <>
            {text(t('insights.story.summary.kicker', { year }), 13, styles.kicker)}
            {text(dnaTitle, 30, styles.hero, 3)}
            <View style={{ gap: 18 * scale, alignItems: 'center' }}>
              {stat(
                formatWatchTimeBreakdown(story.datedMinutes),
                t('insights.timeInStories.watchTimeLabel'),
                'time',
              )}
              {peak
                ? stat(
                    formatMonthLongName(peak.month),
                    t('insights.story.summary.bestMonth'),
                    'month',
                  )
                : null}
              {stat(
                number(insights.yourYear.activeDays),
                t('insights.story.activeDaysLabel', { count: insights.yourYear.activeDays }),
                'days',
              )}
            </View>
          </>
        );
    }
  };

  // Year-only watches belong to this year; unknown ones cannot be placed in any year.
  const notes: string[] = [];
  if (isTimeBasedStoryCard(kind)) {
    const yearOnly = insights.yourYear.yearOnlyCount ?? 0;
    if (yearOnly > 0) {
      notes.push(t('insights.story.footnote.yearOnly', { count: yearOnly }));
    }
    if (story.unknownDateCount > 0) {
      notes.push(t('insights.story.footnote.unknown', { count: story.unknownDateCount }));
    }
  }

  return (
    <View
      collapsable={false}
      style={[styles.card, { width, height: (width * 16) / 9, padding: 22 * scale }]}
      testID={`year-story-card-${kind}`}
    >
      {posterUri ? (
        <Image
          source={{ uri: posterUri }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          blurRadius={22}
          cachePolicy="memory-disk"
        />
      ) : null}
      <LinearGradient
        colors={['rgba(10,10,15,0.62)', 'rgba(10,10,15,0.84)', 'rgba(10,10,15,0.97)']}
        style={StyleSheet.absoluteFill}
      />
      <View style={[styles.content, { gap: 14 * scale }]}>{body()}</View>
      <View style={{ gap: 8 * scale }}>
        {notes.length > 0 ? (
          <View testID="year-story-footnote">{text(notes.join(' '), 9, styles.footnote, 4)}</View>
        ) : null}
        <View style={[styles.footer, { paddingTop: 8 * scale, gap: 10 * scale }]}>
          <AppDownloadQr
            value={buildAppDownloadUrl('year')}
            // About 18% of the card width (~195 px in the 1080 px export), so it scans from a screen.
            size={54 * scale}
            testID="year-story-qr"
          />
          <View style={{ gap: 2 * scale }}>
            {text('MOVIE CAVE', 13, styles.brand)}
            {text(
              `${t('insights.share.qrCaption')} · ${formatAppDownloadAddress()}`,
              8.5,
              styles.store,
              2,
            )}
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    overflow: 'hidden',
    backgroundColor: '#120E16',
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kicker: {
    color: colors.textSecondary,
    letterSpacing: 1.6,
    textAlign: 'center',
  },
  hero: {
    color: colors.accentStrong,
    fontFamily: authTypography.wordmarkSemibold,
    textAlign: 'center',
  },
  display: {
    color: colors.textPrimary,
    fontFamily: authTypography.wordmarkSemibold,
    textAlign: 'center',
  },
  body: {
    color: colors.textPrimary,
    textAlign: 'center',
    flexShrink: 1,
  },
  accent: {
    color: colors.accentStrong,
    fontWeight: '700',
    textAlign: 'center',
  },
  label: {
    color: colors.textSecondary,
    textAlign: 'center',
  },
  alignStart: {
    textAlign: 'left',
  },
  genreLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  track: {
    borderRadius: 3,
    backgroundColor: 'rgba(236, 210, 150, 0.18)',
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    backgroundColor: colors.accentStrong,
  },
  bars: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    alignSelf: 'stretch',
  },
  barSlot: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  bar: {
    borderRadius: 3,
    backgroundColor: 'rgba(236, 210, 150, 0.32)',
  },
  barPeak: {
    backgroundColor: colors.accentStrong,
  },
  versus: {
    flexDirection: 'row',
    alignSelf: 'stretch',
    justifyContent: 'space-evenly',
    alignItems: 'flex-start',
  },
  footnote: {
    color: colors.textMuted,
    textAlign: 'center',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(236, 210, 150, 0.4)',
  },
  brand: {
    color: colors.accentStrong,
    fontWeight: '700',
    letterSpacing: 2.4,
    textAlign: 'center',
  },
  store: {
    color: colors.textSecondary,
    textAlign: 'center',
  },
});
