import type { TFunction } from 'i18next';
import { getAppWebBaseUrl } from '@/config/app-web-url';

/** The public web address of a member's profile, for example https://moviecaveapp.com/u/ayse_d. */
export function buildPublicProfileUrl(handle: string): string {
  return `${getAppWebBaseUrl()}/u/${encodeURIComponent(handle)}`;
}

export function buildPublicProfileShareMessage(url: string, t: TFunction): string {
  return `${t('publicProfile.shareMessage')}\n${url}`;
}
