import { render, waitFor } from '@testing-library/react-native';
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
  beforeEach(() => {
    jest.clearAllMocks();
    mockUser = { id: 'user-1', createdAt: '2026-12-06T00:00:00Z' };
    mockOnboarding = { isSuccess: false, isError: false };
  });

  it('opens the flow once for an eligible account', () => {
    mockOnboarding = { data: { eligible: true }, isSuccess: true, isError: false };
    const view = render(<OnboardingGate />);
    view.rerender(<OnboardingGate />);

    expect(mockPush).toHaveBeenCalledTimes(1);
    expect(mockPush).toHaveBeenCalledWith('/onboarding');
  });

  it('stays closed for accounts that are not eligible or still loading', () => {
    render(<OnboardingGate />);
    mockOnboarding = { data: { eligible: false }, isSuccess: true, isError: false };
    render(<OnboardingGate />);
    mockOnboarding = { isSuccess: false, isError: true };
    render(<OnboardingGate />);

    expect(mockPush).not.toHaveBeenCalled();
  });

  it('opens again for another account signed in on the same device', () => {
    mockOnboarding = { data: { eligible: true }, isSuccess: true, isError: false };
    const view = render(<OnboardingGate />);
    mockUser = { id: 'user-2', createdAt: '2026-12-06T00:00:00Z' };
    view.rerender(<OnboardingGate />);

    expect(mockPush).toHaveBeenCalledTimes(2);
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
