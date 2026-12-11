import { api } from '@/api/client';
import type { ResolveLinkResponse } from './types';

export const RESOLVE_LINK_PATH = '/api/catalog/resolve-link';

export async function resolveSharedLink(
  text: string,
  signal?: AbortSignal,
): Promise<ResolveLinkResponse> {
  return api.post<ResolveLinkResponse>(RESOLVE_LINK_PATH, { text }, { signal });
}
