import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  connectMediaProvider,
  disconnectMediaConnection,
  listMediaConnections,
  rotateMediaConnection,
} from './connections-api';
import type { MediaConnectionCredentials, MediaConnectionProvider } from './types';

const QUERY_KEY = ['media-connections'] as const;

export function useMediaConnections() {
  return useQuery({
    queryKey: QUERY_KEY,
    queryFn: ({ signal }) => listMediaConnections(signal),
    staleTime: 30_000,
  });
}

export function useConnectMediaProvider() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (provider: MediaConnectionProvider) => connectMediaProvider(provider),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: QUERY_KEY });
    },
  });
}

export function useRotateMediaConnection() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (provider: MediaConnectionProvider) => rotateMediaConnection(provider),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: QUERY_KEY });
    },
  });
}

export function useDisconnectMediaConnection() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (provider: MediaConnectionProvider) => disconnectMediaConnection(provider),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: QUERY_KEY });
    },
  });
}

export type { MediaConnectionCredentials };
