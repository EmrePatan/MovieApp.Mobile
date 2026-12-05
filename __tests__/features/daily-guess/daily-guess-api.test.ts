import {
  getDailyGuess,
  linkDailyGuessAccount,
  searchDailyGuessFilms,
  skipDailyGuess,
  submitDailyGuess,
} from '@/features/daily-guess/api/daily-guess-api';

jest.mock('@/api/client', () => ({
  api: {
    get: jest.fn(),
    post: jest.fn(),
  },
}));

const { api } = jest.requireMock('@/api/client');

const KEY = 'player-key-0123456789';

describe('daily guess api', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (api.get as jest.Mock).mockResolvedValue({ items: [] });
    (api.post as jest.Mock).mockResolvedValue({});
  });

  it('reads the day without a session and with the player key', async () => {
    await getDailyGuess('2026-12-02', KEY);

    expect(api.get).toHaveBeenCalledWith('/api/public/daily-guess?date=2026-12-02', {
      authenticated: false,
      headers: { 'X-Daily-Player': KEY },
      signal: undefined,
    });
  });

  it('posts guesses and skips without a session', async () => {
    await submitDailyGuess('2026-12-02', 'movie-1', KEY);
    await skipDailyGuess('2026-12-02', KEY);

    expect(api.post).toHaveBeenNthCalledWith(
      1,
      '/api/public/daily-guess/guess',
      { date: '2026-12-02', movieId: 'movie-1' },
      { authenticated: false, headers: { 'X-Daily-Player': KEY }, signal: undefined },
    );
    expect(api.post).toHaveBeenNthCalledWith(
      2,
      '/api/public/daily-guess/skip',
      { date: '2026-12-02' },
      { authenticated: false, headers: { 'X-Daily-Player': KEY }, signal: undefined },
    );
  });

  it('claims the results for the account with a session, and a stale session does not sign the player out', async () => {
    await linkDailyGuessAccount(KEY);

    expect(api.post).toHaveBeenCalledWith('/api/daily-guess/link', undefined, {
      headers: { 'X-Daily-Player': KEY },
      suppressUnauthorizedHandler: true,
      signal: undefined,
    });
  });

  it('encodes the search text and unwraps the list', async () => {
    (api.get as jest.Mock).mockResolvedValue({ items: [{ movieId: 'a', title: 'A', year: 2000 }] });

    const items = await searchDailyGuessFilms('fast & furious', KEY);

    expect(items).toEqual([{ movieId: 'a', title: 'A', year: 2000 }]);
    expect((api.get as jest.Mock).mock.calls[0][0]).toBe(
      '/api/public/daily-guess/search?q=fast%20%26%20furious',
    );
  });
});
