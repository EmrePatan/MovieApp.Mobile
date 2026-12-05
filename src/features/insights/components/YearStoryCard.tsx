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
import { isTimeBasedStoryCard, type YearStoryCardKind } from '../utils/year-story';

/** Card width the type sizes below are drawn for; other widths scale from it. */
export const YEAR_STORY_BASE_WIDTH = 300;

interface YearStoryCardProps {
  kind: YearStoryCardKind;
  insights: InsightsV3Response;
  year: number;
  width: number;
  coverPath?: string | null;
}

/**
 * One 9:16 story frame. It is captured to an image, so every size follows the card width and the
 * system font scale is ignored: the picture must look the same on every phone.
 */
export function YearStoryCard({ kind, insights, year, width, coverPath }: YearStoryCardProps) {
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
            size={40 * scale}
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
