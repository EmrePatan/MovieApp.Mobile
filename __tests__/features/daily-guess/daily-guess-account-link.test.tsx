import React from 'react';
import { renderHook, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useDailyGuessAccountLink } from '@/features/daily-guess/hooks/useDailyGuessAccountLink';
import { linkDailyGuessAccount } from '@/features/daily-guess/api/daily-guess-api';

const mockUseAuth = jest.fn();

jest.mock('@/auth/useAuth', () => ({
  useAuth: () => mockUseAuth(),
}));

jest.mock('@/features/daily-guess/api/daily-guess-api', () => ({
  linkDailyGuessAccount: jest.fn(),
}));

jest.mock('@/features/daily-guess/daily-guess-storage', () => ({
  getOrCreatePlayerKey: jest.fn().mockResolvedValue('player-key-0123456789'),
}));

function setup(initial: string | null) {
  const queryClient = new QueryClient();
  const invalidate = jest.spyOn(queryClient, 'invalidateQueries');
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  const view = renderHook(({ finished }: { finished: string | null }) => useDailyGuessAccountLink(finished), {
    wrapper,
    initialProps: { finished: initial },
  });
  return { ...view, invalidate };
}

describe('useDailyGuessAccountLink', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (linkDailyGuessAccount as jest.Mock).mockResolvedValue({ linked: 0 });
  });

  it('claims the results once on open for a signed-in player', async () => {
    mockUseAuth.mockReturnValue({ isAuthenticated: true });

    const { rerender } = setup(null);
    await waitFor(() => expect(linkDailyGuessAccount).toHaveBeenCalledTimes(1));
    expect(linkDailyGuessAccount).toHaveBeenCalledWith('player-key-0123456789', expect.anything());

    rerender({ finished: null });
    expect(linkDailyGuessAccount).toHaveBeenCalledTimes(1);
  });

  it('never calls the server for a guest', () => {
    mockUseAuth.mockReturnValue({ isAuthenticated: false });

    setup('2026-12-05');

    expect(linkDailyGuessAccount).not.toHaveBeenCalled();
  });

  it('claims again when a game finishes and refreshes insights only when something was claimed', async () => {
    mockUseAuth.mockReturnValue({ isAuthenticated: true });
    (linkDailyGuessAccount as jest.Mock).mockResolvedValueOnce({ linked: 0 }).mockResolvedValueOnce({ linked: 1 });

    const { rerender, invalidate } = setup(null);
    await waitFor(() => expect(linkDailyGuessAccount).toHaveBeenCalledTimes(1));
    expect(invalidate).not.toHaveBeenCalled();

    rerender({ finished: '2026-12-05' });
    await waitFor(() => expect(linkDailyGuessAccount).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(invalidate).toHaveBeenCalledWith({ queryKey: ['insights'] }));
  });

  it('tries again later when the claim fails', async () => {
    mockUseAuth.mockReturnValue({ isAuthenticated: true });
    (linkDailyGuessAccount as jest.Mock).mockRejectedValueOnce(new Error('offline'));

    const { rerender } = setup(null);
    await waitFor(() => expect(linkDailyGuessAccount).toHaveBeenCalledTimes(1));

    rerender({ finished: '2026-12-05' });
    await waitFor(() => expect(linkDailyGuessAccount).toHaveBeenCalledTimes(2));
  });
});
