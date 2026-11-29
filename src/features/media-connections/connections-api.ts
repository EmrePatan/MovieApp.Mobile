import { api } from '@/api/client';
import { getApiBaseUrl } from '@/api/config';
import type {
  MediaConnectionCredentials,
  MediaConnectionListResponse,
  MediaConnectionProvider,
} from './types';

const PATH = '/api/connections';

export function resolveWebhookUrl(webhookUrl: string): string {
  if (/^https?:\/\//i.test(webhookUrl)) {
    return webhookUrl;
  }
  const base = getApiBaseUrl().replace(/\/$/, '');
  const path = webhookUrl.startsWith('/') ? webhookUrl : `/${webhookUrl}`;
  return `${base}${path}`;
}

export async function listMediaConnections(signal?: AbortSignal): Promise<MediaConnectionListResponse> {
  return api.get<MediaConnectionListResponse>(PATH, { signal });
}

export async function connectMediaProvider(
  provider: MediaConnectionProvider,
): Promise<MediaConnectionCredentials> {
  return api.post<MediaConnectionCredentials>(`${PATH}/${provider}`);
}

export async function rotateMediaConnection(
  provider: MediaConnectionProvider,
): Promise<MediaConnectionCredentials> {
  return api.post<MediaConnectionCredentials>(`${PATH}/${provider}/rotate`);
}

export async function disconnectMediaConnection(provider: MediaConnectionProvider): Promise<void> {
  await api.delete(`${PATH}/${provider}`);
}
