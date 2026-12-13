import { getCatalogShareCanonicalHost } from '@/config/catalog-share-hosts';

/** Which shared card a download link came from, so visits can be told apart on the web side. */
export type AppDownloadLinkSource = 'dna' | 'year' | 'awards';

/**
 * The public "get the app" page. It sends phones to the App Store or Google Play, so one link
 * works for whoever sees the card, whatever phone the sharer has.
 */
export function buildAppDownloadUrl(source: AppDownloadLinkSource): string {
  return `https://${getCatalogShareCanonicalHost()}/app/?ref=${source}`;
}

/** Short address printed under the QR code, e.g. "moviecaveapp.com/app". */
export function formatAppDownloadAddress(): string {
  return `${getCatalogShareCanonicalHost()}/app`;
}
