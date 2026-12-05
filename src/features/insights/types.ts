export interface InsightsMovieDnaLabel {
  code: string;
  category: string;
  label: string;
}

export interface InsightsTasteGenre {
  genreId: string;
  name: string;
  weight: number;
  sharePercent: number;
}

export interface InsightsWatchingMix {
  movieTitleCount: number;
  seriesTitleCount: number;
  movieSharePercent: number;
  seriesSharePercent: number;
}

export interface InsightsV3MovieDna {
  identityTitle: string;
  identityCodes: string[];
  labels: InsightsMovieDnaLabel[];
  topGenres: InsightsTasteGenre[];
  watchingMix: InsightsWatchingMix;
}

export interface InsightsV3MonthlyActivity {
  year: number;
  month: number;
  movies: number;
  episodes: number;
  total: number;
}

export interface InsightsV3MonthHighlight {
  year: number;
  month: number;
  movies: number;
  episodes: number;
  total: number;
}

export interface InsightsV3DayActivity {
  dayOfYear: number;
  total: number;
}

export interface InsightsV3RatingOutlier {
  contentType: string;
  contentId: string;
  title: string;
  year: number | null;
  posterPath: string | null;
  /** 1-10; half of it is the star rating. */
  score: number;
  /** TMDB average on the same 1-10 scale. */
  communityAverage: number;
}

/** Counts and minutes cover only watches dated to the day: no year-only or unknown dates. */
export interface InsightsV3YearStory {
  datedMovies: number;
  datedEpisodes: number;
  datedMinutes: number;
  /** Account-wide: an unknown date belongs to no year. */
  unknownDateCount: number;
  ratingOutlier: InsightsV3RatingOutlier | null;
}

export interface InsightsV3YourYear {
  months: InsightsV3MonthlyActivity[];
  /** Per-day watch counts for the heatmap; absent on older backends. */
  days?: InsightsV3DayActivity[];
  /** Watches that only have a year, so they are on no month or day; absent on older backends. */
  yearOnlyCount?: number;
  /** Figures for the shareable year story; absent on older backends. */
  story?: InsightsV3YearStory;
  activeDays: number;
  peakMonth: InsightsV3MonthHighlight | null;
  favoriteWeekday: number | string | null;
}

export interface InsightsV3RisingGenre {
  genreId: string;
  name: string;
  currentYearSharePercent: number;
  previousYearSharePercent: number;
  shareDeltaPercent: number;
}

export interface InsightsV3Taste {
  genres: InsightsTasteGenre[];
  risingGenre: InsightsV3RisingGenre | null;
}

export interface InsightsV3TimeInStories {
  totalMinutes: number;
  movieMinutes: number;
  episodeMinutes: number;
  yearMinutes: number;
  runtimeCoveragePercent: number;
}

export interface InsightsRatingsDistributionItem {
  stars: number;
  count: number;
}

export interface InsightsV3GenreRating {
  genreId: string;
  name: string;
  ratingCount: number;
  averageStars: number;
}

export interface InsightsV3Ratings {
  count: number;
  averageStars: number | null;
  distribution: InsightsRatingsDistributionItem[];
  highestRatedGenre: InsightsV3GenreRating | null;
  lowestRatedGenre: InsightsV3GenreRating | null;
}

export interface InsightsEraBucket {
  bucket: string;
  count: number;
  percent: number | null;
}

export interface InsightsV3OldestTitle {
  contentType: string;
  contentId: string;
  title: string;
  year: number | null;
  posterPath: string | null;
}

export interface InsightsV3Era {
  decades: InsightsEraBucket[];
  favoriteDecade: string | null;
  unknownCount: number;
  oldestTitle: InsightsV3OldestTitle | null;
}

export interface InsightsV3WeeklyPeak {
  year: number;
  week: number;
  count: number;
}

export interface InsightsV3Records {
  longestStreakDays: number | null;
  bestMovieWeek: InsightsV3WeeklyPeak | null;
  bestEpisodeWeek: InsightsV3WeeklyPeak | null;
  highestRatingStars: number | null;
}

/** Current counts only a run that is still alive (last day was today or yesterday). */
export interface InsightsV3Streaks {
  currentWatchStreakDays: number;
  longestWatchStreakDays: number;
  currentDailyStreakDays: number;
  longestDailyStreakDays: number;
  dailyPuzzlesSolved: number;
  /** Any day the user watched, rated or played the puzzle. Absent on servers that predate it. */
  currentActivityStreakDays?: number;
  longestActivityStreakDays?: number;
  /** Weeks with at least `ACTIVE_DAYS_PER_STREAK_WEEK` active days, in a row. */
  currentActivityWeeks?: number;
  longestActivityWeeks?: number;
  activeDaysThisWeek?: number;
}

/** Mirrors the server rule (ActivityStreaks.ActiveDaysPerStreakWeek). */
export const ACTIVE_DAYS_PER_STREAK_WEEK = 3;

export interface InsightsAchievement {
  id: string;
  category: string;
  title: string;
  currentValue: number;
  targetValue: number;
  achieved: boolean;
  achievedAt: string | null;
  /** Rung of the family ladder (1 = bronze … 5 = legend). Absent on older servers. */
  tier?: number;
}

export interface InsightsV3Meta {
  memberSinceUtc: string;
  generatedAtUtc: string;
  timeZone: string;
  year: number;
}

export interface InsightsCompareGenre {
  genreId: string;
  name: string;
  myShare: number;
  theirShare: number;
}

export interface InsightsCompareKeyword {
  keywordId: string;
  name: string;
}

export interface InsightsCompareResponse {
  matchPercent: number;
  sharedGenres: InsightsCompareGenre[];
  myTopGenres: string[];
  theirTopGenres: string[];
  myWatchMinutes: number;
  theirWatchMinutes: number;
  keywordMatchPercent?: number | null;
  sharedKeywords?: InsightsCompareKeyword[];
}

export interface InsightsV3Response {
  meta: InsightsV3Meta;
  movieDna: InsightsV3MovieDna;
  yourYear: InsightsV3YourYear;
  yourTaste: InsightsV3Taste;
  timeInStories: InsightsV3TimeInStories;
  yourRatings: InsightsV3Ratings;
  yourEra: InsightsV3Era;
  yourRecords: InsightsV3Records;
  achievements: InsightsAchievement[];
  /** Absent on servers that predate streaks. */
  streaks?: InsightsV3Streaks | null;
}
