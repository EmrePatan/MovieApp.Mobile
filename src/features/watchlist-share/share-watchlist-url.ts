import type { TFunction } from 'i18next';
import { Alert, Platform, Share } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { buildWatchlistShareMessage } from './build-watchlist-share-message';

/**
 * Opens the system share sheet for a watchlist link.
 * Desktop browsers often have no Web Share API, and react-native-web's Share then rejects,
 * which used to show "link could not be created" for a link that was created. There the link is copied.
 */
export async function shareWatchlistUrl(url: string, t: TFunction): Promise<void> {
  if (Platform.OS === 'web' && typeof navigator !== 'undefined' && typeof navigator.share !== 'function') {
    await Clipboard.setStringAsync(url);
    Alert.alert(t('watchlistShare.linkCopied'));
    return;
  }

  const message = buildWatchlistShareMessage(url, t);
  await Share.share({ message, title: t('common.watchlist') });
}
