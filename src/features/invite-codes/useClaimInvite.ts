import { useCallback, useRef, useState } from 'react';
import { useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { isApiError } from '@/api/errors';
import { watchlistsQueryKey } from '@/features/watchlists/hooks/watchlist-query-keys';
import { claimInviteCode } from './api/invite-codes-api';
import { deferOnboardingForInvite } from './onboarding-deferral';
import { clearPendingInvite } from './pending-invite-store';
import { buildInviteTargetRoute } from './invite-routes';

export type ClaimFailure = 'gone' | 'full' | 'rate_limited' | 'failed';

export function claimFailureFor(error: unknown): ClaimFailure {
  if (isApiError(error)) {
    if (error.kind === 'not_found') return 'gone';
    if (error.kind === 'conflict') return 'full';
    if (error.kind === 'rate_limited') return 'rate_limited';
  }

  return 'failed';
}

/**
 * Uses a code and opens what it points at. Runs at most once per screen: the server also treats a
 * repeat as a no-op, but a second navigation would stack the same screen twice.
 */
export function useClaimInvite() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const started = useRef(false);
  const [failure, setFailure] = useState<ClaimFailure | null>(null);
  const [claiming, setClaiming] = useState(false);

  const claim = useCallback(
    async (code: string) => {
      if (started.current) {
        return;
      }

      started.current = true;
      setClaiming(true);
      setFailure(null);

      try {
        const claimed = await claimInviteCode(code);
        const route = buildInviteTargetRoute(claimed);
        // Before the pending invite goes: the first-run flow must never see a gap between the two.
        deferOnboardingForInvite();
        await clearPendingInvite();
        if (claimed.kind === 'watchlist') {
          // The new list and its members must show up without waiting for a refetch.
          void queryClient.invalidateQueries({ queryKey: watchlistsQueryKey() });
        }

        if (!route) {
          setFailure('failed');
          return;
        }

        router.replace(route);
      } catch (error) {
        const reason = claimFailureFor(error);
        if (reason === 'gone' || reason === 'full') {
          await clearPendingInvite();
        }

        started.current = false;
        setFailure(reason);
      } finally {
        setClaiming(false);
      }
    },
    [queryClient, router],
  );

  return { claim, claiming, failure };
}
