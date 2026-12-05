import { buildWatchlistShareMessage } from '@/features/watchlist-share/build-watchlist-share-message';
import {
  buildWatchlistShareRouterPath,
  parseWatchlistShareDeepLink,
} from '@/auth/watchlist-share-deep-link';
import { resolveWatchlistShareDeepLinkRouterPath } from '@/auth/watchlist-share-deep-link-route';

const TOKEN = 'abcdefghijklmnopqrstuvwxyz123456';

describe('watchlist share deep links', () => {
  it('parses canonical HTTPS watchlist URL', () => {
    expect(parseWatchlistShareDeepLink(`https://moviecaveapp.com/watchlist/${TOKEN}`)).toBe(
      TOKEN,
    );
  });

  it('resolves router path for public watchlist screen', () => {
    expect(
      resolveWatchlistShareDeepLinkRouterPath(`https://moviecaveapp.com/watchlist/${TOKEN}`),
    ).toBe(buildWatchlistShareRouterPath(TOKEN));
  });

  it('leaves a list id path alone so it opens the private list, not the public share page', () => {
    const listId = '3f2a9c1e-7b4d-4e8a-9c2f-1a2b3c4d5e6f';
    expect(parseWatchlistShareDeepLink(`/watchlist/${listId}`)).toBeNull();
    expect(parseWatchlistShareDeepLink(`https://moviecaveapp.com/watchlist/${listId}`)).toBeNull();
    expect(resolveWatchlistShareDeepLinkRouterPath(`moviecave:///watchlist/${listId.toUpperCase()}`)).toBeNull();
  });

  it('still parses a real 43-char base64url share token', () => {
    const token = 'Ab3_-xYz0123456789abcdefghijklmnopqrstuvwxy';
    expect(token).toHaveLength(43);
    expect(parseWatchlistShareDeepLink(`/watchlist/${token}`)).toBe(token);
  });
});

describe('watchlist share message', () => {
  it('includes exactly one URL in the share message', () => {
    const url = `https://moviecaveapp.com/watchlist/${TOKEN}`;
    const t = (key: string) => (key === 'watchlistShare.messageIntro' ? 'Intro' : key);
    const message = buildWatchlistShareMessage(url, t);
    const matches = message.match(/https:\/\/[^\s]+/g) ?? [];
    expect(matches).toHaveLength(1);
    expect(matches[0]).toBe(url);
  });
});
