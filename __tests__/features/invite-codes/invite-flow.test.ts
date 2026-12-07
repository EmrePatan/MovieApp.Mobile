import AsyncStorage from '@react-native-async-storage/async-storage';
import { redirectSystemPath } from '../../../app/+native-intent';
import { isAnonymousShareRoute } from '@/auth/auth-route-policy';
import { resolveInviteDeepLinkRouterPath } from '@/auth/invite-deep-link';
import {
  consumePendingAnonymousShareDeepLinkPath,
  peekPendingAnonymousShareDeepLinkPath,
  resetPendingAnonymousShareDeepLinkForTests,
} from '@/auth/pending-anonymous-share-deep-link';
import { captureInstallReferrerInvite } from '@/features/invite-codes/install-referrer';
import {
  deferOnboardingForInvite,
  resetOnboardingDeferralForTests,
  shouldDeferOnboardingForInvite,
} from '@/features/invite-codes/onboarding-deferral';
import {
  clearPendingInvite,
  hydratePendingInvite,
  peekPendingInvite,
  resetPendingInviteForTests,
  savePendingInvite,
} from '@/features/invite-codes/pending-invite-store';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

let mockOs = 'android';
jest.mock('react-native', () => ({
  Platform: {
    get OS() {
      return mockOs;
    },
  },
}));

const mockGetInstallReferrer = jest.fn();
jest.mock('expo-application', () => ({
  getInstallReferrerAsync: (...args: unknown[]) => mockGetInstallReferrer(...args),
}));

describe('invite deep links', () => {
  beforeEach(() => resetPendingAnonymousShareDeepLinkForTests());

  it('maps link and scheme to the join screen and remembers it like any share link', () => {
    expect(resolveInviteDeepLinkRouterPath('https://moviecaveapp.com/join/ABCD2345')).toBe('/join/ABCD2345');
    expect(redirectSystemPath({ path: 'movieapp://join/ABCD-2345', initial: true })).toBe('/join/ABCD2345');
    expect(peekPendingAnonymousShareDeepLinkPath()).toBe('/join/ABCD2345');
    expect(consumePendingAnonymousShareDeepLinkPath()).toBe('/join/ABCD2345');
  });

  it('leaves other links alone', () => {
    expect(redirectSystemPath({ path: '/some/other/path', initial: false })).toBe('/some/other/path');
    expect(peekPendingAnonymousShareDeepLinkPath()).toBeNull();
  });

  it('lets a guest reach the join and code-entry screens without being sent to login', () => {
    expect(isAnonymousShareRoute(['join', '[code]'])).toBe(true);
    expect(isAnonymousShareRoute(['invite-code'])).toBe(true);
    expect(isAnonymousShareRoute(['(tabs)', 'profile'])).toBe(false);
  });
});

describe('pending invite store', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    resetPendingInviteForTests();
  });

  it('survives a restart: what was saved is read back', async () => {
    await savePendingInvite('abcd-2345', 'typed');
    expect(peekPendingInvite()).toMatchObject({ code: 'ABCD2345', source: 'typed' });

    resetPendingInviteForTests();
    expect(peekPendingInvite()).toBeNull();
    await hydratePendingInvite();
    expect(peekPendingInvite()).toMatchObject({ code: 'ABCD2345', source: 'typed' });
  });

  it('does not store something that is not a code, and clearing removes it from disk', async () => {
    await savePendingInvite('nope', 'link');
    expect(peekPendingInvite()).toBeNull();

    await savePendingInvite('ABCD2345', 'link');
    await clearPendingInvite();
    resetPendingInviteForTests();
    await hydratePendingInvite();
    expect(peekPendingInvite()).toBeNull();
  });

  it('drops an invite older than the server would honour, and survives a corrupt entry', async () => {
    await AsyncStorage.setItem(
      'invite-codes.pending.v1',
      JSON.stringify({ code: 'ABCD2345', source: 'link', savedAt: Date.now() - 15 * 24 * 60 * 60 * 1000 }),
    );
    await hydratePendingInvite();
    expect(peekPendingInvite()).toBeNull();

    resetPendingInviteForTests();
    await AsyncStorage.setItem('invite-codes.pending.v1', '{not json');
    await expect(hydratePendingInvite()).resolves.toBeUndefined();
    expect(peekPendingInvite()).toBeNull();
  });

  it('keeps a code saved while the read was still running', async () => {
    await AsyncStorage.setItem(
      'invite-codes.pending.v1',
      JSON.stringify({ code: 'ZZZZ2222', source: 'link', savedAt: Date.now() }),
    );
    const reading = hydratePendingInvite();
    await savePendingInvite('ABCD2345', 'typed');
    await reading;
    expect(peekPendingInvite()?.code).toBe('ABCD2345');
  });
});

describe('install referrer', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    resetPendingInviteForTests();
    mockGetInstallReferrer.mockReset();
  });

  it('turns an invite in the referrer into a pending invite, once', async () => {
    mockOs = 'android';
    mockGetInstallReferrer.mockResolvedValue('utm_campaign=web_invite&invite=ABCD2345');

    await expect(captureInstallReferrerInvite()).resolves.toBe('ABCD2345');
    expect(peekPendingInvite()).toMatchObject({ code: 'ABCD2345', source: 'install_referrer' });

    await clearPendingInvite();
    await expect(captureInstallReferrerInvite()).resolves.toBeNull();
    expect(mockGetInstallReferrer).toHaveBeenCalledTimes(1);
  });

  it('does nothing on iOS and when the referrer has no invite', async () => {
    mockOs = 'ios';
    await expect(captureInstallReferrerInvite()).resolves.toBeNull();
    expect(mockGetInstallReferrer).not.toHaveBeenCalled();

    mockOs = 'android';
    mockGetInstallReferrer.mockResolvedValue('utm_source=google-play&utm_medium=organic');
    await expect(captureInstallReferrerInvite()).resolves.toBeNull();
    expect(peekPendingInvite()).toBeNull();
  });

  it('tries again next launch when the referrer service fails', async () => {
    mockOs = 'android';
    mockGetInstallReferrer.mockRejectedValueOnce(new Error('service unavailable'));
    await expect(captureInstallReferrerInvite()).resolves.toBeNull();

    mockGetInstallReferrer.mockResolvedValueOnce('invite=ABCD2345');
    await expect(captureInstallReferrerInvite()).resolves.toBe('ABCD2345');
  });
});

describe('first-run flow after an invite', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    resetPendingInviteForTests();
    resetOnboardingDeferralForTests();
  });

  it('runs normally for someone with no invite', async () => {
    await expect(shouldDeferOnboardingForInvite()).resolves.toBe(false);
  });

  it('waits while an invite is still pending, also right after a restart', async () => {
    await savePendingInvite('ABCD2345', 'link');
    resetPendingInviteForTests();
    await expect(shouldDeferOnboardingForInvite()).resolves.toBe(true);
  });

  it('waits after an invite was opened this session', async () => {
    deferOnboardingForInvite();
    await expect(shouldDeferOnboardingForInvite()).resolves.toBe(true);
  });
});
