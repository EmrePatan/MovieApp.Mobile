import type { InsightsV3Response, InsightsV3YearStory } from '../types';

/**
 * A card is left out, not padded, when there is too little behind it to be worth sharing.
 * "Dated" means exact or day precision: year-only and unknown dates never feed a time card.
 */
export const YEAR_STORY_THRESHOLDS = {
  /** Dated watches in the year before there is a story at all. */
  datedWatches: 5,
  /** Distinct titles behind the (all-time) Film DNA. */
  dnaTitles: 5,
  /** Dated runtime before hours read as a figure. */
  datedMinutes: 120,
  /** Watches in the best month. */
  peakMonthWatches: 5,
  /** With a single active month, calling it the best one says nothing. */
  activeMonths: 2,
} as const;

export type YearStoryCardKind = 'cover' | 'dna' | 'hours' | 'month' | 'outlier' | 'summary';

/** Cards whose figures come from watch dates; they carry the excluded-dates footnote. */
const TIME_BASED: ReadonlySet<YearStoryCardKind> = new Set([
  'cover',
  'hours',
  'month',
  'outlier',
  'summary',
]);

export function isTimeBasedStoryCard(kind: YearStoryCardKind): boolean {
  return TIME_BASED.has(kind);
}

/**
 * The cards to show, in order. Empty when the year is too thin, or when the server predates the
 * story figures (without them undated watches could not be kept out of the time cards).
 */
export function buildYearStoryCards(insights: InsightsV3Response): YearStoryCardKind[] {
  const story: InsightsV3YearStory | undefined = insights.yourYear.story;
  if (!story || story.datedMovies + story.datedEpisodes < YEAR_STORY_THRESHOLDS.datedWatches) {
    return [];
  }

  const { movieDna, yourYear } = insights;
  const highlights: YearStoryCardKind[] = [];

  const dnaTitles = movieDna.watchingMix.movieTitleCount + movieDna.watchingMix.seriesTitleCount;
  if (movieDna.topGenres.length > 0 && dnaTitles >= YEAR_STORY_THRESHOLDS.dnaTitles) {
    highlights.push('dna');
  }

  if (story.datedMinutes >= YEAR_STORY_THRESHOLDS.datedMinutes) {
    highlights.push('hours');
  }

  const activeMonths = yourYear.months.filter((month) => month.total > 0).length;
  if (
    yourYear.peakMonth &&
    yourYear.peakMonth.total >= YEAR_STORY_THRESHOLDS.peakMonthWatches &&
    activeMonths >= YEAR_STORY_THRESHOLDS.activeMonths
  ) {
    highlights.push('month');
  }

  if (story.ratingOutlier) {
    highlights.push('outlier');
  }

  if (highlights.length === 0) {
    return [];
  }

  // A recap of a single highlight would only repeat the card before it.
  return highlights.length >= 2 ? ['cover', ...highlights, 'summary'] : ['cover', ...highlights];
}
