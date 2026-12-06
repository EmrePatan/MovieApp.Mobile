import { useEffect, useRef } from 'react';
import { useRouter } from 'expo-router';
import { useAuth } from '@/auth/useAuth';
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
    router.push('/onboarding');
  }, [data?.eligible, router, userId]);

  return null;
}
