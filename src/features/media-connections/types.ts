export type MediaConnectionProvider = 'plex' | 'jellyfin';

export interface MediaConnectionSummary {
  provider: MediaConnectionProvider | string;
  linkedAtUtc: string;
  lastEventAtUtc: string | null;
}

export interface MediaConnectionListResponse {
  items: MediaConnectionSummary[];
}

export interface MediaConnectionCredentials {
  provider: MediaConnectionProvider | string;
  webhookUrl: string;
  webhookToken: string;
  linkedAtUtc: string;
}
