import { getAppWebBaseUrl } from '@/config/app-web-url';

/** Public store / install landing used by soft CTAs on shared surfaces. */
export function buildGetAppUrl(): string {
  return `${getAppWebBaseUrl()}/app`;
}
