import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/auth/useAuth';
import { invalidateLibraryQueries } from '@/features/library/utils/invalidate-library-queries';
import {
  getWatchlistInvitations,
  getWatchlistMembers,
  inviteWatchlistMember,
  removeWatchlistMember,
  respondToWatchlistInvitation,
} from '../api/watchlists-api';
import {
  watchlistInvitationsQueryKey,
  watchlistMembersQueryKey,
  watchlistQueryKey,
  watchlistsQueryKey,
} from './watchlist-query-keys';

type QueryClient = ReturnType<typeof useQueryClient>;

function invalidateSharedListQueries(queryClient: QueryClient, watchlistId: string) {
  void queryClient.invalidateQueries({ queryKey: watchlistsQueryKey() });
  void queryClient.invalidateQueries({ queryKey: watchlistQueryKey(watchlistId) });
  void queryClient.invalidateQueries({ queryKey: watchlistInvitationsQueryKey() });
  // Accepting or declining changes the invite rows in the social inbox.
  void queryClient.invalidateQueries({ queryKey: ['social', 'notifications'] });
  // "Is this title in one of my lists" now covers more (or fewer) lists.
  void queryClient.invalidateQueries({ queryKey: ['watchlist-membership'] });
}

export function useWatchlistMembers(watchlistId: string, enabled = true) {
  const { isAuthenticated } = useAuth();

  return useQuery({
    queryKey: watchlistMembersQueryKey(watchlistId),
    queryFn: ({ signal }) => getWatchlistMembers(watchlistId, signal),
    enabled: isAuthenticated && enabled && watchlistId.length > 0,
    staleTime: 15_000,
  });
}

export function useWatchlistInvitations(enabled = true) {
  const { isAuthenticated } = useAuth();

  return useQuery({
    queryKey: watchlistInvitationsQueryKey(),
    queryFn: ({ signal }) => getWatchlistInvitations(signal),
    enabled: isAuthenticated && enabled,
    staleTime: 15_000,
  });
}

export function useInviteWatchlistMember(watchlistId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (userId: string) => inviteWatchlistMember(watchlistId, userId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: watchlistMembersQueryKey(watchlistId) });
    },
  });
}

/** Owner removes someone or cancels an invite; with the viewer's own id the viewer leaves. */
export function useRemoveWatchlistMember(watchlistId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (userId: string) => removeWatchlistMember(watchlistId, userId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: watchlistMembersQueryKey(watchlistId) });
      invalidateSharedListQueries(queryClient, watchlistId);
      invalidateLibraryQueries(queryClient);
    },
  });
}

export function useRespondToWatchlistInvitation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ watchlistId, action }: { watchlistId: string; action: 'accept' | 'decline' }) =>
      respondToWatchlistInvitation(watchlistId, action),
    onSuccess: (_result, { watchlistId }) => {
      invalidateSharedListQueries(queryClient, watchlistId);
      invalidateLibraryQueries(queryClient);
    },
  });
}
