import {
  getAwardEvent,
  getAwardLeaderboard,
  listAwardEvents,
  putAwardPrediction,
} from '@/features/award-league/api/award-league-api';

jest.mock('@/api/client', () => ({
  api: { get: jest.fn().mockResolvedValue({}), put: jest.fn().mockResolvedValue({}) },
}));

const { api } = jest.requireMock('@/api/client');

describe('award league api', () => {
  beforeEach(() => jest.clearAllMocks());

  it('reads events and one event with the session', async () => {
    await listAwardEvents();
    await getAwardEvent('oscars-2027');
    expect(api.get).toHaveBeenNthCalledWith(1, '/api/awards/events', { signal: undefined });
    expect(api.get).toHaveBeenNthCalledWith(2, '/api/awards/events/oscars-2027', { signal: undefined });
  });

  it('puts the pick under the category key, escaped', async () => {
    await putAwardPrediction('oscars-2027', 'best picture/x', 'n-1');
    expect(api.put).toHaveBeenCalledWith(
      '/api/awards/events/oscars-2027/predictions/best%20picture%2Fx',
      { nomineeId: 'n-1' },
    );
  });

  it('asks for the chosen leaderboard scope', async () => {
    await getAwardLeaderboard('oscars-2027', 'following');
    expect(api.get).toHaveBeenCalledWith('/api/awards/events/oscars-2027/leaderboard?scope=following', { signal: undefined });
  });
});
