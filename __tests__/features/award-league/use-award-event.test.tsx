import React from 'react';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ApiError } from '@/api/errors';
import { getAwardEvent, putAwardPrediction } from '@/features/award-league/api/award-league-api';
import { useAwardEvent } from '@/features/award-league/hooks/useAwardEvent';
import { detail } from './award-league-fixtures';

jest.mock('@/features/award-league/api/award-league-api', () => ({
  getAwardEvent: jest.fn(),
  putAwardPrediction: jest.fn(),
}));

function setup() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return renderHook(() => useAwardEvent('oscars-2027', true), { wrapper });
}

describe('useAwardEvent', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (getAwardEvent as jest.Mock).mockResolvedValue(detail());
  });

  it('shows a pick at once and keeps it when the server accepts', async () => {
    let resolve: (value: unknown) => void = () => {};
    (putAwardPrediction as jest.Mock).mockReturnValue(new Promise((done) => { resolve = done; }));
    const { result } = setup();
    await waitFor(() => expect(result.current.detail).not.toBeNull());

    act(() => result.current.pick('best-picture', 'b'));
    await waitFor(() => expect(result.current.detail?.categories[0].myNomineeId).toBe('b'));

    await act(async () => resolve({ categoryKey: 'best-picture', nomineeId: 'b' }));
    expect(putAwardPrediction).toHaveBeenCalledWith('oscars-2027', 'best-picture', 'b');
    expect(result.current.pickError).toBeNull();
  });

  it('rolls the pick back and reloads when picks closed on the server', async () => {
    (putAwardPrediction as jest.Mock).mockRejectedValue(new ApiError({ kind: 'conflict', status: 409 }));
    const { result } = setup();
    await waitFor(() => expect(result.current.detail).not.toBeNull());
    (getAwardEvent as jest.Mock).mockResolvedValue(detail({ status: 'locked' }));

    act(() => result.current.pick('best-picture', 'a'));

    await waitFor(() => expect(result.current.pickError).not.toBeNull());
    await waitFor(() => expect(result.current.detail?.status).toBe('locked'));
    expect(result.current.detail?.categories[0].myNomineeId).toBeNull();
    expect(getAwardEvent).toHaveBeenCalledTimes(2);
  });

  it('sends two quick picks in order', async () => {
    const order: string[] = [];
    (putAwardPrediction as jest.Mock).mockImplementation(async (_slug, _key, nomineeId: string) => {
      order.push(`start:${nomineeId}`);
      await new Promise((done) => setTimeout(done, nomineeId === 'a' ? 30 : 0));
      order.push(`end:${nomineeId}`);
      return { categoryKey: 'best-picture', nomineeId };
    });
    const { result } = setup();
    await waitFor(() => expect(result.current.detail).not.toBeNull());

    act(() => {
      result.current.pick('best-picture', 'a');
      result.current.pick('best-picture', 'b');
    });

    await waitFor(() => expect(order).toHaveLength(4));
    expect(order).toEqual(['start:a', 'end:a', 'start:b', 'end:b']);
    expect(result.current.detail?.categories[0].myNomineeId).toBe('b');
  });
});
