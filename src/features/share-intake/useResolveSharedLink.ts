import { useQuery } from '@tanstack/react-query';
import { resolveSharedLink } from './api';

/** Resolving can import a missing title, so it runs once per text and is not retried by itself. */
export function useResolveSharedLink(text: string | null, enabled: boolean) {
  return useQuery({
    queryKey: ['share-intake', 'resolve', text],
    queryFn: ({ signal }) => resolveSharedLink(text as string, signal),
    enabled: enabled && text !== null,
    retry: false,
    staleTime: Infinity,
    gcTime: 0,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
}
