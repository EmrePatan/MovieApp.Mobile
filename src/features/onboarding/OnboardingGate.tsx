import { useEffect, useRef } from 'react';
import { useRouter } from 'expo-router';
import { useAuth } from '@/auth/useAuth';
import { shouldDeferOnboardingForInvite } from '@/features/invite-codes/onboarding-deferral';
import { useOnboardingState } from './onboarding-api';

/**
 * Opens the onboarding flow once per session for accounts the server marks eligible:
 * new, empty and not finished. Leaving it half-way brings it back on the next launch.
 */
export function OnboardingGate() {
  const router = useRouter();
  const { user } = useAuth();
  const { data } = useOnboardingState();
  const presentedForUserId = useRef<string | null>(null);
  const userId = user?.id ?? null;

  useEffect(() => {
    if (!data?.eligible || !userId || presentedForUserId.current === userId) {
      return;
    }

    presentedForUserId.current = userId;
    // Someone who came by an invite sees the room, list or profile first; this flow waits for the next launch.
    void shouldDeferOnboardingForInvite().then((defer) => {
      if (!defer) {
        router.push('/onboarding');
      }
    });
  }, [data?.eligible, router, userId]);

  return null;
}
