import type { TFunction } from 'i18next';
import { Alert, Platform, Share } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { shareWatchlistUrl } from '@/features/watchlist-share/share-watchlist-url';

jest.mock('react-native', () => ({
  Alert: { alert: jest.fn() },
  Platform: { OS: 'ios' },
  Share: { share: jest.fn(() => Promise.resolve({ action: 'sharedAction' })) },
}));
jest.mock('expo-clipboard', () => ({ setStringAsync: jest.fn(() => Promise.resolve(true)) }));

const t = ((key: string) => key) as unknown as TFunction;
const URL = 'https://moviecaveapp.com/watchlist/Ab3_-xYz0123456789abcdefghijklmnopqrstuvwxy';
const platform = Platform as { OS: string };
const global = globalThis as unknown as { navigator?: { share?: unknown } };

describe('shareWatchlistUrl', () => {
  const previousNavigator = global.navigator;

  afterEach(() => {
    platform.OS = 'ios';
    global.navigator = previousNavigator;
    jest.clearAllMocks();
  });

  it('opens the native share sheet on iOS/Android', async () => {
    await shareWatchlistUrl(URL, t);
    expect(Share.share).toHaveBeenCalledTimes(1);
    expect(Clipboard.setStringAsync).not.toHaveBeenCalled();
  });

  it('copies the link on a browser without the Web Share API instead of failing', async () => {
    platform.OS = 'web';
    global.navigator = {};
    await shareWatchlistUrl(URL, t);
    expect(Clipboard.setStringAsync).toHaveBeenCalledWith(URL);
    expect(Alert.alert).toHaveBeenCalledWith('watchlistShare.linkCopied');
    expect(Share.share).not.toHaveBeenCalled();
  });

  it('uses the Web Share API when the browser has it', async () => {
    platform.OS = 'web';
    global.navigator = { share: jest.fn() };
    await shareWatchlistUrl(URL, t);
    expect(Share.share).toHaveBeenCalledTimes(1);
    expect(Clipboard.setStringAsync).not.toHaveBeenCalled();
  });
});
