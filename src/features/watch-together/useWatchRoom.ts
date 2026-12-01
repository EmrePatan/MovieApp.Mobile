import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { useIsFocused } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { socialQueryKeys } from '@/features/social/hooks/social-query-keys';
import type { WatchRoom } from './types';
import { shouldRetryVote, watchRoomPollInterval } from './watch-room-logic';
import { getOrCreateWatchRoom, type StoredWatchRoom } from './watch-room-storage';
import { watchTogetherApi } from './watch-together-api';

/** True while the screen is on top and the app is in the foreground. */
function useIsScreenActive(): boolean {
  const isFocused = useIsFocused();
  const [appState, setAppState] = useState(AppState.currentState);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', setAppState);
    return () => subscription.remove();
  }, []);

  return isFocused && appState !== 'background' && appState !== 'inactive';
}

export function useWatchRoom(token: string) {
  const queryClient = useQueryClient();
  const isActive = useIsScreenActive();
  const [stored, setStored] = useState<StoredWatchRoom | null>(null);
  const [pending, setPending] = useState<ReadonlySet<number>>(new Set());

  useEffect(() => {
    let cancelled = false;
    void getOrCreateWatchRoom(token).then((room) => {
      if (!cancelled) {
        setStored(room);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [token]);

  const participantKey = stored?.token === token ? stored.participantKey : null;
  const queryKey = ['watch-room', token, participantKey] as const;

  const query = useQuery({
    queryKey,
    enabled: participantKey !== null && isActive,
    queryFn: ({ signal }) => watchTogetherApi.get(token, participantKey!, signal),
    staleTime: 0,
    refetchInterval: (current) => watchRoomPollInterval(current.state.data, isActive),
  });

  /** A poll still in flight is older than this response and must not overwrite it. */
  const show = async (room: WatchRoom) => {
    await queryClient.cancelQueries({ queryKey });
    queryClient.setQueryData(queryKey, room);
  };

  const refresh = () => queryClient.invalidateQueries({ queryKey });

  const join = useMutation({
    mutationFn: (body: { displayName?: string; providerIds?: number[] }) =>
      watchTogetherApi.join(token, participantKey!, body),
    onSuccess: show,
    onError: refresh,
  });

  const leave = useMutation({
    mutationFn: () => watchTogetherApi.leave(token, participantKey!),
    onSettled: refresh,
  });

  const start = useMutation({
    mutationFn: (roomId: string) => watchTogetherApi.start(roomId),
    onSuccess: show,
    onError: refresh,
  });

  const removeParticipant = useMutation({
    mutationFn: ({ roomId, participantId }: { roomId: string; participantId: string }) =>
      watchTogetherApi.removeParticipant(roomId, participantId),
    onSettled: refresh,
  });

  const setPostConsent = useMutation({
    mutationFn: (showName: boolean) =>
      watchTogetherApi.setPostConsent(token, participantKey!, showName),
    onSuccess: async (room) => {
      await show(room);
      void queryClient.invalidateQueries({ queryKey: socialQueryKeys.all });
    },
    onError: refresh,
  });

  const sharePost = useMutation({
    mutationFn: () => watchTogetherApi.sharePost(token, participantKey!),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: socialQueryKeys.all }),
    // Either way the room now says what happened, e.g. someone else shared it first.
    onSettled: refresh,
  });

  const vote = useMutation({
    // One at a time, so quick swipes reach the server in order.
    scope: { id: `watch-room-vote:${token}` },
    mutationFn: ({ position, liked }: { position: number; liked: boolean }) =>
      watchTogetherApi.vote(token, participantKey!, position, liked),
    retry: shouldRetryVote,
    retryDelay: (attempt) => 1000 * (attempt + 1),
    onSuccess: show,
    onError: (_error, { position }) => {
      // The card comes back so it can be voted on again.
      setPending((current) => new Set([...current].filter((item) => item !== position)));
      void refresh();
    },
  });

  const castVote = (position: number, liked: boolean) => {
    if (pending.has(position)) {
      return;
    }
    setPending((current) => new Set(current).add(position));
    vote.mutate({ position, liked });
  };

  return {
    query,
    room: query.data,
    inviteUrl: stored?.inviteUrl ?? null,
    pending,
    castVote,
    voteError: vote.error,
    join,
    leave,
    start,
    removeParticipant,
    setPostConsent,
    sharePost,
  };
}
