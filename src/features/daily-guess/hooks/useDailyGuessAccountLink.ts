import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/auth/useAuth';
import { linkDailyGuessAccount } from '../api/daily-guess-api';
import { getOrCreatePlayerKey } from '../daily-guess-storage';

/**
 * Plays stay anonymous; a signed-in player's results are claimed for the account afterwards so they
 * count toward achievements and streaks. Runs once when the screen opens (which also claims every
 * earlier day played on this device) and again each time a game finishes. Failures are ignored:
 * the claim is repeatable and the next visit tries again.
 */
export function useDailyGuessAccountLink(finishedDate: string | null) {
  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();
  const lastLinkRef = useRef<string | null>(null);

  useEffect(() => {
    if (!isAuthenticated) {
      lastLinkRef.current = null;
      return;
    }

    // One claim per signed-in session on open, plus one per finished day.
    const marker = finishedDate ?? 'open';
    if (lastLinkRef.current === marker) {
      return;
    }

    lastLinkRef.current = marker;
    const controller = new AbortController();
    void (async () => {
      try {
        const result = await linkDailyGuessAccount(await getOrCreatePlayerKey(), controller.signal);
        if ((result?.linked ?? 0) > 0) {
          void queryClient.invalidateQueries({ queryKey: ['insights'] });
        }
      } catch {
        // A cancelled request was replaced by a newer one that owns the marker.
        if (!controller.signal.aborted) {
          lastLinkRef.current = null;
        }
      }
    })();

    return () => controller.abort();
  }, [finishedDate, isAuthenticated, queryClient]);
}
