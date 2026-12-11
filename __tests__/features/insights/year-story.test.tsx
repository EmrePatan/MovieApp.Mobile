import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { PixelRatio, Platform, Share } from 'react-native';
import { toUpperForLocale } from '@/utils/uppercase';
import { YearStoryCard } from '@/features/insights/components/YearStoryCard';
import { storyCaptureSize, YearStorySheet } from '@/features/insights/components/YearStorySheet';
import { trackProductMetric } from '@/features/metrics/track-product-metric';
import type { InsightsV3Response, InsightsV3YearStory } from '@/features/insights/types';
import { insightsV3Fixture } from '@/features/insights/utils/insights-fixtures';
import { buildYearStoryCards } from '@/features/insights/utils/year-story';
import { stage2De } from '@/i18n/locales/stage2-de';
import { stage2En } from '@/i18n/locales/stage2-en';
import { stage2Es } from '@/i18n/locales/stage2-es';
import { stage2Fr } from '@/i18n/locales/stage2-fr';
import { stage2It } from '@/i18n/locales/stage2-it';
import { stage2Pt } from '@/i18n/locales/stage2-pt';
import { stage2Tr } from '@/i18n/locales/stage2-tr';

jest.mock('@/features/metrics/track-product-metric', () => ({
  trackProductMetric: jest.fn(),
}));

const mockCaptureRef = jest.fn();
jest.mock('react-native-view-shot', () => ({ captureRef: (...args: unknown[]) => mockCaptureRef(...args) }));

const mockSetStringAsync = jest.fn((_text: string) => Promise.resolve(true));
jest.mock('expo-clipboard', () => ({
  setStringAsync: (text: string) => mockSetStringAsync(text),
}));

const mockShareAsync = jest.fn();
jest.mock('expo-sharing', () => ({
  isAvailableAsync: () => Promise.resolve(true),
  shareAsync: (...args: unknown[]) => mockShareAsync(...args),
}));

const story: InsightsV3YearStory = {
  datedMovies: 20,
  datedEpisodes: 40,
  datedMinutes: 3000,
  unknownDateCount: 7,
  ratingOutlier: {
    contentType: 'movie',
    contentId: 'm1',
    title: 'Contrarian Pick',
    year: 1999,
    posterPath: null,
    score: 3,
    communityAverage: 8.2,
  },
};

function insightsWith(
  storyOverrides: Partial<InsightsV3YearStory> | null = {},
  yearOverrides: Partial<InsightsV3Response['yourYear']> = {},
): InsightsV3Response {
  return {
    ...insightsV3Fixture,
    yourYear: {
      ...insightsV3Fixture.yourYear,
      yearOnlyCount: 3,
      story: storyOverrides === null ? undefined : { ...story, ...storyOverrides },
      ...yearOverrides,
    },
  };
}

describe('buildYearStoryCards', () => {
  it('builds the full eight-card story when every card has enough data', () => {
    expect(buildYearStoryCards(insightsWith())).toEqual([
      'cover',
      'dna',
      'hours',
      'month',
      'streak',
      'ratings',
      'outlier',
      'summary',
    ]);
  });

  it('adds the goal card after hours only when a goal exists with films counted', () => {
    const goal = (watched: number, target: number | null) => ({
      year: 2026,
      goal: target === null ? null : { movieTarget: target, showTarget: null, updatedAtUtc: 'x' },
      progress: { moviesWatched: watched, moviesByMonth: Array(12).fill(0), yearOnlyMovies: 0, showsCompleted: 0 },
    });

    expect(buildYearStoryCards(insightsWith(), goal(10, 50))).toContain('goal');
    const cards = buildYearStoryCards(insightsWith(), goal(10, 50));
    expect(cards.indexOf('goal')).toBe(cards.indexOf('hours') + 1);
    expect(buildYearStoryCards(insightsWith(), goal(0, 50))).not.toContain('goal');
    expect(buildYearStoryCards(insightsWith(), goal(10, null))).not.toContain('goal');
    expect(buildYearStoryCards(insightsWith())).not.toContain('goal');
  });

  it('leaves the streak card out under three days and the ratings card under five ratings', () => {
    const thin: InsightsV3Response = {
      ...insightsWith(),
      yourRecords: { ...insightsV3Fixture.yourRecords, longestStreakDays: 2 },
      yourRatings: { ...insightsV3Fixture.yourRatings, count: 4 },
    };
    expect(buildYearStoryCards(thin)).not.toContain('streak');
    expect(buildYearStoryCards(thin)).not.toContain('ratings');

    const edge: InsightsV3Response = {
      ...thin,
      yourRecords: { ...thin.yourRecords, longestStreakDays: 3 },
      yourRatings: { ...thin.yourRatings, count: 5 },
    };
    expect(buildYearStoryCards(edge)).toEqual(expect.arrayContaining(['streak', 'ratings']));
  });

  it('leaves the ratings card out without an average, and the streak card without a streak', () => {
    const none: InsightsV3Response = {
      ...insightsWith(),
      yourRecords: { ...insightsV3Fixture.yourRecords, longestStreakDays: null },
      yourRatings: { ...insightsV3Fixture.yourRatings, averageStars: null },
    };
    const cards = buildYearStoryCards(none);
    expect(cards).not.toContain('streak');
    expect(cards).not.toContain('ratings');
  });

  it('has no story without server figures, since undated watches could not be excluded', () => {
    expect(buildYearStoryCards(insightsWith(null))).toEqual([]);
  });

  it('has no story below five dated watches, however many are undated', () => {
    const insights = insightsWith(
      { datedMovies: 2, datedEpisodes: 2, unknownDateCount: 900 },
      { yearOnlyCount: 500 },
    );
    expect(buildYearStoryCards(insights)).toEqual([]);
  });

  it('drops each thin card on its own', () => {
    const insights: InsightsV3Response = {
      ...insightsWith(
        { datedMinutes: 119, ratingOutlier: null },
        { peakMonth: { year: 2026, month: 6, movies: 4, episodes: 0, total: 4 } },
      ),
      yourRecords: { ...insightsV3Fixture.yourRecords, longestStreakDays: 1 },
      yourRatings: { ...insightsV3Fixture.yourRatings, count: 0, averageStars: null },
    };
    // Only the DNA is left, so there is nothing to recap.
    expect(buildYearStoryCards(insights)).toEqual(['cover', 'dna']);
  });

  it('does not call the only active month the best one', () => {
    const months = insightsV3Fixture.yourYear.months.map((month) => ({
      ...month,
      total: month.month === 6 ? 30 : 0,
    }));
    expect(buildYearStoryCards(insightsWith({}, { months }))).not.toContain('month');
  });

  it('has no story when only the cover would remain', () => {
    const insights: InsightsV3Response = {
      ...insightsWith({ datedMinutes: 0, ratingOutlier: null }, { peakMonth: null }),
      movieDna: { ...insightsV3Fixture.movieDna, topGenres: [] },
      yourRecords: { ...insightsV3Fixture.yourRecords, longestStreakDays: 0 },
      yourRatings: { ...insightsV3Fixture.yourRatings, count: 0, averageStars: null },
    };
    expect(buildYearStoryCards(insights)).toEqual([]);
  });
});

describe('YearStorySheet', () => {
  const insights = insightsWith();

  const renderSheet = () =>
    render(
      <YearStorySheet
        visible
        onClose={jest.fn()}
        insights={insights}
        year={2026}
        cards={buildYearStoryCards(insights)}
      />,
    );

  beforeEach(() => {
    jest.clearAllMocks();
    mockCaptureRef.mockResolvedValue('file:///story.png');
    mockShareAsync.mockResolvedValue(undefined);
  });

  it('pages through cards and footnotes only the time-based ones', () => {
    renderSheet();
    expect(screen.getByTestId('year-story-card-cover')).toBeTruthy();
    expect(screen.getByText(/3 watches with only a year are not counted/)).toBeTruthy();
    expect(screen.getByText(/7 watches with an unknown date are not counted/)).toBeTruthy();
    expect(screen.getByText('MOVIE CAVE')).toBeTruthy();
    // One link for every viewer: the web page sends each phone to its own store.
    expect(screen.getByText(/moviecaveapp\.com\/app$/)).toBeTruthy();
    expect(screen.queryByText(/apps\.apple\.com|play\.google\.com/)).toBeNull();
    expect(screen.getByTestId('year-story-qr', { includeHiddenElements: true })).toBeTruthy();

    fireEvent.press(screen.getByTestId('year-story-next'));
    expect(screen.getByTestId('year-story-card-dna')).toBeTruthy();
    expect(screen.queryByTestId('year-story-footnote')).toBeNull();

    fireEvent.press(screen.getByTestId('year-story-next'));
    expect(screen.getByText('50')).toBeTruthy();
    expect(screen.getByTestId('year-story-footnote')).toBeTruthy();
  });

  it('exports a 1080x1920 image and counts one share for a double tap', async () => {
    let release: () => void = () => {};
    mockShareAsync.mockImplementation(
      () => new Promise<void>((resolve) => (release = resolve)),
    );
    renderSheet();

    await act(async () => {
      fireEvent.press(screen.getByTestId('year-story-share'));
      fireEvent.press(screen.getByTestId('year-story-share'));
    });
    expect(trackProductMetric).not.toHaveBeenCalled();
    await act(async () => release());

    expect(mockCaptureRef).toHaveBeenCalledTimes(1);
    const options = mockCaptureRef.mock.calls[0][1];
    expect(options).toMatchObject(storyCaptureSize(Platform.OS, PixelRatio.get()));
    expect(trackProductMetric).toHaveBeenCalledTimes(1);
    expect(trackProductMetric).toHaveBeenCalledWith('year_story_shared');
    // The image share carries no text, so the caption is on the clipboard before it opens.
    expect(mockSetStringAsync).toHaveBeenCalledTimes(1);
    expect(mockSetStringAsync.mock.calls[0][0]).toContain(
      'https://moviecaveapp.com/app/?ref=year',
    );
  });

  it('shares the caption with the download link when the image fails', async () => {
    const spy = jest.spyOn(Share, 'share').mockResolvedValue({ action: Share.sharedAction });
    mockCaptureRef.mockRejectedValue(new Error('capture broke'));
    renderSheet();

    await act(async () => {
      fireEvent.press(screen.getByTestId('year-story-share'));
    });

    const message = (spy.mock.calls[0][0] as { message: string }).message;
    expect(message).toContain('2026');
    expect(message).toContain('https://moviecaveapp.com/app/?ref=year');
    expect(trackProductMetric).toHaveBeenCalledWith('year_story_shared');
    spy.mockRestore();
  });

  it('sizes the capture in points on iOS and in pixels elsewhere', () => {
    expect(storyCaptureSize('ios', 3)).toEqual({ width: 360, height: 640 });
    expect(storyCaptureSize('android', 2.625)).toEqual({ width: 1080, height: 1920 });
    expect(storyCaptureSize('web', 2)).toEqual({ width: 1080, height: 1920 });
  });

  it('says why the image failed and does not count a dismissed text fallback', async () => {
    const spy = jest.spyOn(Share, 'share').mockResolvedValue({ action: Share.dismissedAction });
    mockCaptureRef.mockRejectedValue(new Error('capture broke'));
    renderSheet();

    await act(async () => {
      fireEvent.press(screen.getByTestId('year-story-share'));
    });

    expect(screen.getByTestId('year-story-failure')).toBeTruthy();
    expect(spy).toHaveBeenCalled();
    expect(trackProductMetric).not.toHaveBeenCalled();
    spy.mockRestore();
  });
});

describe('streak and ratings cards', () => {
  const streaks = {
    currentWatchStreakDays: 4,
    longestWatchStreakDays: 9,
    currentDailyStreakDays: 0,
    longestDailyStreakDays: 0,
    dailyPuzzlesSolved: 0,
  };
  const renderCard = (kind: 'streak' | 'ratings', insights: InsightsV3Response) =>
    render(<YearStoryCard kind={kind} insights={insights} year={2026} width={300} />);

  it('shows the longest streak, a live streak, the best week, and says it is all-time', () => {
    renderCard('streak', { ...insightsWith(), streaks });

    expect(screen.getByText('9')).toBeTruthy();
    expect(screen.getByText('days in a row')).toBeTruthy();
    expect(screen.getByText('Still going: 4 days')).toBeTruthy();
    expect(screen.getByText('Best week: 5 films')).toBeTruthy();
    expect(screen.getByText(stage2En.insights.story.dna.scope)).toBeTruthy();
    // All-time figures: no "ignored dates" footnote on this card.
    expect(screen.queryByTestId('year-story-footnote')).toBeNull();
  });

  it('hides the live streak when it ended or is a single day', () => {
    renderCard('streak', { ...insightsWith(), streaks: { ...streaks, currentWatchStreakDays: 1 } });
    expect(screen.queryByText(/Still going/)).toBeNull();
  });

  it('shows the average, the best and the toughest genre', () => {
    renderCard('ratings', insightsWith());

    expect(screen.getByText('★ 4.1')).toBeTruthy();
    expect(screen.getByText('Based on 26 ratings')).toBeTruthy();
    expect(screen.getByText('Highest-rated genre')).toBeTruthy();
    expect(screen.getByText('Toughest on')).toBeTruthy();
    expect(screen.getByText(`★ ${insightsV3Fixture.yourRatings.highestRatedGenre!.averageStars.toFixed(1)}`)).toBeTruthy();
  });

  it('names a lone rated genre once, not as both best and toughest', () => {
    const lone = insightsV3Fixture.yourRatings.lowestRatedGenre!;
    renderCard('ratings', {
      ...insightsWith(),
      yourRatings: {
        ...insightsV3Fixture.yourRatings,
        highestRatedGenre: null,
        lowestRatedGenre: lone,
      },
    });

    expect(screen.queryByText('Highest-rated genre')).toBeNull();
    expect(screen.getByText('Toughest on')).toBeTruthy();

    renderCard('ratings', {
      ...insightsWith(),
      yourRatings: {
        ...insightsV3Fixture.yourRatings,
        highestRatedGenre: lone,
        lowestRatedGenre: lone,
      },
    });
    expect(screen.getAllByText('Highest-rated genre').length).toBeGreaterThan(0);
  });
});

describe('year story translations', () => {
  it('keeps the dot on the Turkish capital I', () => {
    expect(toUpperForLocale('Sinemayla geçen yılım', 'tr-TR')).toBe('SİNEMAYLA GEÇEN YILIM');
    expect(toUpperForLocale('My year in film', 'en-US')).toBe('MY YEAR IN FILM');
  });

  const keys = (value: unknown, prefix = ''): string[] =>
    typeof value === 'object' && value !== null
      ? Object.entries(value).flatMap(([key, child]) => keys(child, `${prefix}${key}.`))
      : [`${prefix}:${(String(value).match(/{{\w+}}/g) ?? []).sort().join('')}`];

  it('carries the same keys and placeholders in all seven languages', () => {
    const english = keys(stage2En.insights.story).sort();
    expect(english.length).toBeGreaterThan(25);
    for (const locale of [stage2Tr, stage2De, stage2Es, stage2Fr, stage2It, stage2Pt]) {
      expect(keys(locale.insights.story).sort()).toEqual(english);
    }
  });

  it('carries the share card keys and placeholders in all seven languages', () => {
    const english = keys(stage2En.insights.share).sort();
    expect(english).toContain('message.:{{dna}}{{url}}');
    for (const locale of [stage2Tr, stage2De, stage2Es, stage2Fr, stage2It, stage2Pt]) {
      expect(keys(locale.insights.share).sort()).toEqual(english);
    }
  });

  it('uses the requested Turkish caption', () => {
    expect(stage2Tr.insights.share.message).toMatch(/^Bende Movie Cave'de şöyle çıktı: /);
  });
});
