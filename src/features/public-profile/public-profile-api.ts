import { api } from '@/api/client';
import type {
  PublicProfileResolveResponse,
  PublicProfileSettings,
  UpdatePublicProfileSettingsRequest,
} from './types';

export const publicProfileSettingsPath = () => '/api/social/privacy/public-profile';
export const publicProfileResolvePath = (handle: string) =>
  `/api/social/public-profiles/${encodeURIComponent(handle)}`;

export function getPublicProfileSettings(signal?: AbortSignal) {
  return api.get<PublicProfileSettings>(publicProfileSettingsPath(), { signal });
}

export function updatePublicProfileSettings(request: UpdatePublicProfileSettingsRequest) {
  return api.put<PublicProfileSettings>(publicProfileSettingsPath(), request);
}

/** Anonymous: maps a public handle to the member id, 404 unless the member opted in. */
export function resolvePublicProfileHandle(handle: string, signal?: AbortSignal) {
  return api.get<PublicProfileResolveResponse>(publicProfileResolvePath(handle), { signal });
}
