import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/auth/useAuth';
import { getPublicProfileSettings, updatePublicProfileSettings } from './public-profile-api';
import type { UpdatePublicProfileSettingsRequest } from './types';

export const publicProfileQueryKey = ['public-profile', 'settings'] as const;

export function usePublicProfileSettings() {
  const { isAuthenticated } = useAuth();
  return useQuery({
    queryKey: publicProfileQueryKey,
    queryFn: ({ signal }) => getPublicProfileSettings(signal),
    enabled: isAuthenticated,
    staleTime: 30_000,
  });
}

export function useUpdatePublicProfileSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (request: UpdatePublicProfileSettingsRequest) => updatePublicProfileSettings(request),
    onSuccess: (settings) => {
      queryClient.setQueryData(publicProfileQueryKey, settings);
    },
  });
}
