import { render, waitFor } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  deferOnboardingForInvite,
  resetOnboardingDeferralForTests,
} from '@/features/invite-codes/onboarding-deferral';
import { resetPendingInviteForTests, savePendingInvite } from '@/features/invite-codes/pending-invite-store';
import { OnboardingGate } from '@/features/onboarding/OnboardingGate';
import { LibraryImportIntroModal } from '@/features/library-import/LibraryImportIntroModal';
import { shouldShowLibraryImportIntro } from '@/features/library-import/library-import-intro-storage';

const mockPush = jest.fn();
let mockUser: { id: string; createdAt: string } | null = { id: 'user-1', createdAt: '2026-12-06T00:00:00Z' };
let mockOnboarding: {
  data?: { eligible: boolean; startedAtUtc?: string | null };
  isSuccess: boolean;
  isError: boolean;
} = { isSuccess: false, isError: false };

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock('@/auth/useAuth', () => ({
  useAuth: () => ({ user: mockUser, isAuthenticated: !!mockUser, isSessionRestored: true }),
}));
jest.mock('@/features/onboarding/onboarding-api', () => ({
  useOnboardingState: () => mockOnboarding,
}));
jest.mock('@/features/library-import/library-import-intro-storage', () => ({
  shouldShowLibraryImportIntro: jest.fn(async () => true),
  markLibraryImportIntroSeen: jest.fn(async () => undefined),
}));
jest.mock('@/components/layout/AppBottomSheet', () => {
  const { Text } = jest.requireActual('react-native');
  return {
    AppBottomSheet: ({ visible, title }: { visible: boolean; title: string }) =>
      visible ? <Text testID="intro-sheet">{title}</Text> : null,
  };
});

const shouldShowMock = shouldShowLibraryImportIntro as jest.Mock;

describe('onboarding gate', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    await AsyncStorage.clear();
    resetPendingInviteForTests();
    resetOnboardingDeferralForTests();
    mockUser = { id: 'user-1', createdAt: '2026-12-06T00:00:00Z' };
    mockOnboarding = { isSuccess: false, isError: false };
  });

  it('opens the flow once for an eligible account', async () => {
    mockOnboarding = { data: { eligible: true }, isSuccess: true, isError: false };
    const view = render(<OnboardingGate />);
    view.rerender(<OnboardingGate />);

    await waitFor(() => expect(mockPush).toHaveBeenCalledTimes(1));
    expect(mockPush).toHaveBeenCalledWith('/onboarding');
  });

  it('waits for the next launch while an invite is pending', async () => {
    await savePendingInvite('ABCD2345', 'link');
    mockOnboarding = { data: { eligible: true }, isSuccess: true, isError: false };
    render(<OnboardingGate />);

    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('waits after an invite was opened this session', async () => {
    deferOnboardingForInvite();
    mockOnboarding = { data: { eligible: true }, isSuccess: true, isError: false };
    render(<OnboardingGate />);

    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('stays closed for accounts that are not eligible or still loading', async () => {
    render(<OnboardingGate />);
    mockOnboarding = { data: { eligible: false }, isSuccess: true, isError: false };
    render(<OnboardingGate />);
    mockOnboarding = { isSuccess: false, isError: true };
    render(<OnboardingGate />);

    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('opens again for another account signed in on the same device', async () => {
    mockOnboarding = { data: { eligible: true }, isSuccess: true, isError: false };
    const view = render(<OnboardingGate />);
    mockUser = { id: 'user-2', createdAt: '2026-12-06T00:00:00Z' };
    view.rerender(<OnboardingGate />);

    await waitFor(() => expect(mockPush).toHaveBeenCalledTimes(2));
  });
});

describe('library import intro next to onboarding', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUser = { id: 'user-1', createdAt: '2026-12-06T00:00:00Z' };
  });

  it('waits while the onboarding answer is loading or the flow is due', () => {
    mockOnboarding = { isSuccess: false, isError: false };
    const loading = render(<LibraryImportIntroModal />);
    expect(loading.queryByTestId('intro-sheet')).toBeNull();

    mockOnboarding = { data: { eligible: true }, isSuccess: true, isError: false };
    const due = render(<LibraryImportIntroModal />);
    expect(due.queryByTestId('intro-sheet')).toBeNull();

    expect(shouldShowMock).not.toHaveBeenCalled();
  });

  // Seen on 2026-12-06: after a reinstall the device-only "seen" flag was gone and the tip
  // came back for an account that had already finished onboarding.
  it('stays away after a reinstall once the account went through onboarding', async () => {
    mockOnboarding = {
      data: { eligible: false, startedAtUtc: '2026-12-06T01:00:00Z' },
      isSuccess: true,
      isError: false,
    };
    const view = render(<LibraryImportIntroModal />);
    await Promise.resolve();

    expect(view.queryByTestId('intro-sheet')).toBeNull();
    expect(shouldShowMock).not.toHaveBeenCalled();
  });

  it('shows as before when onboarding is not due or the server lacks it', async () => {
    mockOnboarding = { data: { eligible: false }, isSuccess: true, isError: false };
    const notDue = render(<LibraryImportIntroModal />);
    await waitFor(() => expect(notDue.getByTestId('intro-sheet')).toBeTruthy());

    mockOnboarding = { isSuccess: false, isError: true };
    const oldServer = render(<LibraryImportIntroModal />);
    await waitFor(() => expect(oldServer.getByTestId('intro-sheet')).toBeTruthy());
  });
});
