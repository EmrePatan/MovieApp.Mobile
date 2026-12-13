import React from 'react';
import { render, renderHook, screen, waitFor, within } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { api } from '@/api/client';
import {
  auditVerdict,
  buildAuditRows,
  pickPauseSuggestion,
  useSubscriptionAudit,
  type SubscriptionAudit,
  type SubscriptionAuditProvider,
} from '@/features/subscription-audit/subscription-audit';
import { SubscriptionAuditScreen } from '@/features/subscription-audit/SubscriptionAuditScreen';
import { comparePauseCost } from '@/features/watch-platforms/platform-coverage';
import { subscriptionAuditStrings } from '@/i18n/locales/subscription-audit';
import { initI18nForTests, t } from '../../i18n/i18n-test-utils';

let mockAudit: SubscriptionAudit | undefined;

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn(), back: jest.fn(), canGoBack: () => true }),
}));

jest.mock('@/features/details/shared/components/DetailScreenScaffold', () => ({
  DetailBackButton: () => null,
}));

jest.mock('@/features/regions/hooks/useRegionalPreference', () => ({
  useRegionalPreference: () => ({ region: 'TR', isHydrated: true }),
}));

jest.mock('@/features/discovery/hooks/useDiscoveryWatchProviders', () => ({
  useDiscoveryWatchProviders: () => ({
    isLoading: false,
    data: {
      providers: [
        { providerId: 8, name: 'Netflix', logoPath: null, displayPriority: 0 },
        { providerId: 337, name: 'Disney Plus', logoPath: null, displayPriority: 1 },
        { providerId: 119, name: 'Prime Video', logoPath: null, displayPriority: 2 },
      ],
    },
  }),
}));

jest.mock('@/auth/useAuth', () => ({
  useAuth: () => ({ isAuthenticated: true }),
}));

jest.mock('@/features/profile/utils/profile-timezone', () => ({
  getProfileStatisticsTimeZone: () => 'Europe/Istanbul',
}));

jest.mock('@/features/subscription-audit/subscription-audit', () => {
  const actual = jest.requireActual('@/features/subscription-audit/subscription-audit');
  return {
    ...actual,
    useSubscriptionAudit: (...args: unknown[]) =>
      mockAudit === undefined
        ? actual.useSubscriptionAudit(...args)
        : { data: mockAudit, isError: false, refetch: jest.fn() },
  };
});

const HOUR = 3_600_000;

function provider(overrides: Partial<SubscriptionAuditProvider> & { providerId: number }): SubscriptionAuditProvider {
  return {
    recentWatchedCount: 0,
    watchlistTitleCount: 0,
    exclusiveTitleCount: 0,
    leavingSoonCount: 0,
    leavingSoon: [],
    ...overrides,
  };
}

function audit(overrides: Partial<SubscriptionAudit> = {}): SubscriptionAudit {
  return {
    region: 'TR',
    timeZone: 'Europe/Istanbul',
    windowDays: 90,
    recentWatchedTitles: 12,
    recentCheckedTitles: 10,
    watchlistTitles: 30,
    watchlistCheckedTitles: 30,
    oldestCheckedAtUtc: new Date(Date.now() - 5 * HOUR).toISOString(),
    newestCheckedAtUtc: new Date().toISOString(),
    isStale: false,
    hasLeavingData: true,
    leavingCheckedAtUtc: new Date().toISOString(),
    providers: [
      provider({ providerId: 8, recentWatchedCount: 6, watchlistTitleCount: 14, exclusiveTitleCount: 9 }),
      provider({
        providerId: 337,
        watchlistTitleCount: 3,
        exclusiveTitleCount: 1,
        leavingSoonCount: 2,
        leavingSoon: [
          { mediaType: 'movie', id: 'a', title: 'Leaving One', posterPath: null, leavesAtUtc: '2026-12-14T00:00:00Z' },
          { mediaType: 'tv', id: 'b', title: 'Leaving Two', posterPath: null, leavesAtUtc: '2026-12-20T00:00:00Z' },
        ],
      }),
      provider({ providerId: 119, watchlistTitleCount: 2, exclusiveTitleCount: 0 }),
    ],
    ...overrides,
  };
}

describe('subscription audit model', () => {
  const base = audit();

  it('keeps a platform used lately or one the list depends on', () => {
    expect(auditVerdict(provider({ providerId: 1, recentWatchedCount: 1 }), base)).toBe('keep');
    expect(auditVerdict(provider({ providerId: 1, exclusiveTitleCount: 3 }), base)).toBe('keep');
  });

  it('suggests a pause only with nothing recent and fewer than three list titles only there', () => {
    expect(auditVerdict(provider({ providerId: 1, exclusiveTitleCount: 2 }), base)).toBe('pauseCandidate');
    expect(
      auditVerdict(provider({ providerId: 1, exclusiveTitleCount: 2, leavingSoonCount: 1 }), base),
    ).toBe('useBeforePause');
  });

  it('says nothing when the data cannot support a verdict', () => {
    const idle = provider({ providerId: 1 });
    expect(auditVerdict(idle, { ...base, region: null })).toBe('unclear');
    expect(auditVerdict(idle, { ...base, recentCheckedTitles: 0, watchlistCheckedTitles: 0 })).toBe('unclear');
    // Watched lately, none of it checked: a zero would be a guess.
    expect(auditVerdict(idle, { ...base, recentWatchedTitles: 4, recentCheckedTitles: 0 })).toBe('unclear');
    // Nothing watched lately at all is a real zero.
    expect(auditVerdict(idle, { ...base, recentWatchedTitles: 0, recentCheckedTitles: 0 })).toBe('pauseCandidate');
  });

  it('names the pause candidate in the same cost order as the coverage screen', () => {
    const rows = buildAuditRows(
      audit({
        providers: [
          provider({ providerId: 8, watchlistTitleCount: 5, exclusiveTitleCount: 2 }),
          provider({ providerId: 337, watchlistTitleCount: 4, exclusiveTitleCount: 1 }),
          provider({ providerId: 119, watchlistTitleCount: 2, exclusiveTitleCount: 1 }),
          provider({ providerId: 2, recentWatchedCount: 3 }),
        ],
      }),
      [],
      (id) => `#${id}`,
    );
    expect(rows.map((row) => row.verdict)).toEqual(['pauseCandidate', 'pauseCandidate', 'pauseCandidate', 'keep']);
    expect(pickPauseSuggestion(rows)?.providerId).toBe(119);
    const sorted = [...rows].sort(comparePauseCost).map((row) => row.providerId);
    expect(sorted.slice(0, 3)).toEqual([2, 119, 337]);
  });

  it('suggests no pause when every platform is in use', () => {
    const rows = buildAuditRows(
      audit({ providers: [provider({ providerId: 8, recentWatchedCount: 2 })] }),
      [],
      (id) => `#${id}`,
    );
    expect(pickPauseSuggestion(rows)).toBeNull();
  });
});

describe('subscription audit strings', () => {
  const languages = Object.keys(subscriptionAuditStrings) as (keyof typeof subscriptionAuditStrings)[];

  it('ships seven languages with the same keys', () => {
    expect(languages.sort()).toEqual(['de', 'en', 'es', 'fr', 'it', 'pt', 'tr']);
    const keys = Object.keys(subscriptionAuditStrings.en).sort();
    for (const language of languages) {
      expect(Object.keys(subscriptionAuditStrings[language]).sort()).toEqual(keys);
    }
  });

  it('never mentions money', () => {
    const money = /[$€£₺¥]|\b(price|prices|cost|costs|money|USD|EUR)\b|fiyat|ücret|dinero|precio|Preis|prix|prezzo|preço/i;
    for (const language of languages) {
      for (const value of Object.values(subscriptionAuditStrings[language])) {
        expect(value).not.toMatch(money);
      }
    }
  });
});

describe('useSubscriptionAudit', () => {
  it('sends the device time zone', async () => {
    mockAudit = undefined;
    const get = jest.spyOn(api, 'get').mockResolvedValue(audit());
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>
    );
    const { result } = renderHook(() => useSubscriptionAudit(), { wrapper });
    await waitFor(() => expect(result.current.data).toBeDefined());
    expect(get).toHaveBeenCalledWith(
      '/api/watch-platforms/audit?timeZone=Europe%2FIstanbul',
      expect.objectContaining({ signal: expect.anything() }),
    );
    get.mockRestore();
  });
});

describe('SubscriptionAuditScreen', () => {
  beforeAll(async () => {
    await initI18nForTests('en');
  });

  it('shows each platform with its verdict, recent line, list and leaving titles', () => {
    mockAudit = audit();
    render(<SubscriptionAuditScreen />);

    expect(screen.getByTestId('subscription-audit-headline')).toHaveTextContent(
      t('subscriptionAudit.headlinePause', { name: 'Prime Video' }),
    );
    expect(screen.getByTestId('subscription-audit-verdict-8')).toHaveTextContent(t('subscriptionAudit.verdictKeep'));
    expect(screen.getByTestId('subscription-audit-verdict-337')).toHaveTextContent(
      t('subscriptionAudit.verdictUseBeforePause'),
    );
    expect(screen.getByTestId('subscription-audit-verdict-119')).toHaveTextContent(
      t('subscriptionAudit.verdictPauseCandidate'),
    );

    const netflix = within(screen.getByTestId('subscription-audit-row-8'));
    expect(
      netflix.getByText(t('subscriptionAudit.recent', { count: 6, total: 10, name: 'Netflix' })),
    ).toBeTruthy();
    const disney = within(screen.getByTestId('subscription-audit-row-337'));
    expect(
      disney.getByText(t('subscriptionAudit.recentNone', { total: 10, name: 'Disney Plus' })),
    ).toBeTruthy();
    expect(disney.getByText(t('subscriptionAudit.leaving', { count: 2 }))).toBeTruthy();
    expect(disney.getByText(/Leaving One/)).toBeTruthy();

    expect(screen.getByTestId('subscription-audit-unchecked')).toHaveTextContent(
      t('subscriptionAudit.uncheckedRecent', { count: 2 }),
    );
    expect(screen.queryByTestId('subscription-audit-no-leaving')).toBeNull();
    expect(screen.getByTestId('subscription-audit-freshness')).toHaveTextContent(
      t('platformCoverage.checkedHours', { count: 5 }),
    );
  });

  it('never claims a title was watched on a platform', () => {
    mockAudit = audit();
    render(<SubscriptionAuditScreen />);
    expect(screen.queryByText(/watched (it |them )?on /i)).toBeNull();
    expect(screen.getByText(t('subscriptionAudit.historyNote'))).toBeTruthy();
  });

  it('warns about stale data and a region without leaving data', () => {
    mockAudit = audit({
      isStale: true,
      hasLeavingData: false,
      oldestCheckedAtUtc: new Date(Date.now() - 4 * 24 * HOUR).toISOString(),
    });
    render(<SubscriptionAuditScreen />);

    expect(screen.getByText(t('platformCoverage.staleWarning'))).toBeTruthy();
    expect(screen.getByTestId('subscription-audit-no-leaving')).toHaveTextContent(
      t('subscriptionAudit.noLeavingData'),
    );
    expect(screen.queryByText(t('subscriptionAudit.leaving', { count: 2 }))).toBeNull();
  });

  it('shows empty states for no platforms, no region and nothing checked', () => {
    mockAudit = audit({ providers: [] });
    const first = render(<SubscriptionAuditScreen />);
    expect(screen.getByTestId('subscription-audit-empty')).toHaveTextContent(new RegExp(t('subscriptionAudit.noPlatforms')));
    first.unmount();

    mockAudit = audit({ region: null });
    const second = render(<SubscriptionAuditScreen />);
    expect(screen.getByTestId('subscription-audit-empty')).toHaveTextContent(new RegExp(t('subscriptionAudit.noRegion')));
    second.unmount();

    mockAudit = audit({ recentCheckedTitles: 0, watchlistCheckedTitles: 0 });
    const third = render(<SubscriptionAuditScreen />);
    expect(screen.getByTestId('subscription-audit-empty')).toHaveTextContent(t('platformCoverage.notCheckedYet'));
    expect(screen.queryByTestId('subscription-audit-headline')).toBeNull();
    third.unmount();

    mockAudit = audit({ recentWatchedTitles: 0, recentCheckedTitles: 0, watchlistTitles: 0, watchlistCheckedTitles: 0 });
    render(<SubscriptionAuditScreen />);
    expect(screen.getByTestId('subscription-audit-empty')).toHaveTextContent(t('subscriptionAudit.nothingYet'));
  });
});
