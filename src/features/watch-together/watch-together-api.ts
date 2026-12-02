import { api } from '@/api/client';
import type { DiscoveryWatchProvidersResponse } from '@/features/discovery/watch-provider-types';
import type { WatchRoom, WatchRoomCreated, WatchRoomSummary } from './types';

const HOST_PATH = '/api/watch-rooms';

function publicPath(token: string, suffix = ''): string {
  return `/api/public/watch-rooms/${encodeURIComponent(token)}${suffix}`;
}

function participant(key: string): { headers: Record<string, string> } {
  return { headers: { 'X-Watch-Participant': key } };
}

export const watchTogetherApi = {
  create: (region: string, participantKey: string) =>
    api.post<WatchRoomCreated>(HOST_PATH, { region }, participant(participantKey)),
  listMine: () => api.get<WatchRoomSummary[]>(HOST_PATH),
  start: (roomId: string) => api.post<WatchRoom>(`${HOST_PATH}/${roomId}/start`),
  remove: (roomId: string) => api.delete(`${HOST_PATH}/${roomId}`),
  removeParticipant: (roomId: string, participantId: string) =>
    api.delete(`${HOST_PATH}/${roomId}/participants/${participantId}`),

  get: (token: string, participantKey: string, signal?: AbortSignal) =>
    api.get<WatchRoom>(publicPath(token), { ...participant(participantKey), signal }),
  providers: (token: string, signal?: AbortSignal) =>
    api.get<DiscoveryWatchProvidersResponse>(publicPath(token, '/providers'), { signal }),
  /** Leaving providerIds out lets the server use a signed-in user's saved platforms. */
  join: (
    token: string,
    participantKey: string,
    body: { displayName?: string; providerIds?: number[] },
  ) => api.post<WatchRoom>(publicPath(token, '/join'), body, participant(participantKey)),
  leave: (token: string, participantKey: string) =>
    api.post<void>(publicPath(token, '/leave'), undefined, participant(participantKey)),
  vote: (token: string, participantKey: string, position: number, liked: boolean) =>
    api.post<WatchRoom>(publicPath(token, '/votes'), { position, liked }, participant(participantKey)),
  setPostConsent: (token: string, participantKey: string, showName: boolean) =>
    api.put<WatchRoom>(publicPath(token, '/post-consent'), { showName }, participant(participantKey)),
  sharePost: (token: string, participantKey: string) =>
    api.post<{ activityId: string }>(publicPath(token, '/post'), undefined, participant(participantKey)),
};
