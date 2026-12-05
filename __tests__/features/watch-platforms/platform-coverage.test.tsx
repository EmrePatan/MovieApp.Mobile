import { render, screen } from '@testing-library/react-native';
import {
  buildCoverageRows,
  describeFreshness,
  pickCheapestPause,
  type PlatformCoverage,
} from '@/features/watch-platforms/platform-coverage';
import { PlatformCoverageScreen } from '@/features/watch-platforms/PlatformCoverageScreen';
import { initI18nForTests, t } from '../../i18n/i18n-test-utils';

let mockCoverage: PlatformCoverage | undefined;

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn(), back: jest.fn(), canGoBack: () => true }),
}));

jest.mock('@/features/details/shared/components/DetailScreenScaffold', () => ({
  DetailBackButton: () => null,
}));

jest.mock('@/features/regions/hooks/useRegionalPreference', () => ({
  useRegionalPreference: () => ({ region: 'TR', isHydrated: true }),
}));

let mockCatalogLoading = false;

jest.mock('@/features/discovery/hooks/useDiscoveryWatchProviders', () => ({
  useDiscoveryWatchProviders: () => ({
    isLoading: mockCatalogLoading,
    data: mockCatalogLoading ? undefined : {
      providers: [
        { providerId: 8, name: 'Netflix', logoPath: null, displayPriority: 0 },
        { providerId: 337, name: 'Disney Plus', logoPath: null, displayPriority: 1 },
      ],
    },
  }),
}));

jest.mock('@/features/watch-platforms/platform-coverage', () => ({
  ...jest.requireActual('@/features/watch-platforms/platform-coverage'),
  usePlatformCoverage: () => ({ data: mockCoverage, isError: false, refetch: jest.fn() }),
}));

const HOUR = 3_600_000;

function coverage(overrides: Partial<PlatformCoverage> = {}): PlatformCoverage {
  return {
    region: 'TR',
    totalTitles: 40,
    checkedTitles: 40,
    onYourPlatformsTitles: 20,
    onOtherPlatformsOnlyTitles: 12,
    notStreamingTitles: 8,
    oldestCheckedAtUtc: new Date(Date.now() - 5 * HOUR).toISOString(),
    newestCheckedAtUtc: new Date().toISOString(),
    isStale: false,
    providers: [
      { providerId: 8, titleCount: 18, exclusiveTitleCount: 18 },
      { providerId: 337, titleCount: 2, exclusiveTitleCount: 2 },
    ],
    ...overrides,
  };
}

describe('platform coverage model', () => {
  it('names rows from the catalog and labels unknown ids', () => {
    const rows = buildCoverageRows(
      coverage({ providers: [{ providerId: 99, titleCount: 1, exclusiveTitleCount: 1 }] }),
      [{ providerId: 8, name: 'Netflix', logoPath: '/n.png', displayPriority: 0 }],
      (id) => `#${id}`,
    );
    expect(rows).toEqual([{ providerId: 99, titleCount: 1, exclusiveTitleCount: 1, name: '#99', logoPath: null }]);
  });

  it('picks the platform whose pause loses the fewest titles, only with two or more', () => {
    const row = (providerId: number, titleCount: number, exclusiveTitleCount: number) => ({
      providerId,
      titleCount,
      exclusiveTitleCount,
      name: String(providerId),
      logoPath: null,
    });
    expect(pickCheapestPause([row(8, 18, 18)])).toBeNull();
    expect(pickCheapestPause([row(8, 18, 16), row(337, 4, 2), row(119, 3, 2)])?.providerId).toBe(119);
  });

  it('reports the age of the oldest snapshot and never invents one', () => {
    const now = new Date('2026-12-06T12:00:00Z');
    expect(describeFreshness({ oldestCheckedAtUtc: null, isStale: false }, now)).toEqual({ unit: 'none' });
    expect(describeFreshness({ oldestCheckedAtUtc: 'garbage', isStale: false }, now)).toEqual({ unit: 'none' });
    expect(describeFreshness({ oldestCheckedAtUtc: '2026-12-06T11:40:00Z', isStale: false }, now)).toEqual({
      unit: 'justNow',
      count: 0,
      stale: false,
    });
    expect(describeFreshness({ oldestCheckedAtUtc: '2026-12-06T07:00:00Z', isStale: false }, now)).toEqual({
      unit: 'hours',
      count: 5,
      stale: false,
    });
    expect(describeFreshness({ oldestCheckedAtUtc: '2026-12-02T10:00:00Z', isStale: true }, now)).toEqual({
      unit: 'days',
      count: 4,
      stale: true,
    });
  });
});

describe('PlatformCoverageScreen', () => {
  beforeAll(async () => {
    await initI18nForTests('en');
  });

  it('shows the per-platform split, the pause cost and the check time', () => {
    mockCoverage = coverage();
    render(<PlatformCoverageScreen />);

    expect(screen.getByTestId('platform-coverage-headline')).toHaveTextContent(
      t('platformCoverage.headline', { count: 18, total: 40, name: 'Netflix' }),
    );
    expect(screen.getByTestId('platform-coverage-pause')).toHaveTextContent(
      t('platformCoverage.pauseLoses', { name: 'Disney Plus', count: 2 }),
    );
    expect(screen.getByTestId('platform-coverage-freshness')).toHaveTextContent(
      t('platformCoverage.checkedHours', { count: 5 }),
    );
    expect(screen.queryByText(t('platformCoverage.staleWarning'))).toBeNull();
    expect(screen.queryByTestId('platform-coverage-unchecked')).toBeNull();
  });

  it('warns about old data and says which titles were not counted', () => {
    mockCoverage = coverage({
      checkedTitles: 38,
      isStale: true,
      oldestCheckedAtUtc: new Date(Date.now() - 4 * 24 * HOUR).toISOString(),
    });
    render(<PlatformCoverageScreen />);

    expect(screen.getByText(t('platformCoverage.staleWarning'))).toBeTruthy();
    expect(screen.getByTestId('platform-coverage-headline')).toHaveTextContent(
      t('platformCoverage.headlineChecked', { count: 18, total: 38, name: 'Netflix' }),
    );
    expect(screen.getByTestId('platform-coverage-unchecked')).toHaveTextContent(
      t('platformCoverage.unchecked', { count: 2 }),
    );
  });

  it('waits for platform names instead of showing bare ids', () => {
    mockCoverage = coverage();
    mockCatalogLoading = true;
    try {
      render(<PlatformCoverageScreen />);
      expect(screen.queryByTestId('platform-coverage-headline')).toBeNull();
      expect(screen.queryByText(/#8/)).toBeNull();
    } finally {
      mockCatalogLoading = false;
    }
  });

  it('does not show numbers before anything was checked', () => {
    mockCoverage = coverage({ checkedTitles: 0, oldestCheckedAtUtc: null, newestCheckedAtUtc: null });
    render(<PlatformCoverageScreen />);

    expect(screen.getByText(t('platformCoverage.notCheckedYet'))).toBeTruthy();
    expect(screen.queryByTestId('platform-coverage-headline')).toBeNull();
  });
});
