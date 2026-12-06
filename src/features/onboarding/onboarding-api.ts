import { useQuery } from '@tanstack/react-query';
import { api } from '@/api/client';
import { useAuth } from '@/auth/useAuth';

/** New-account onboarding state, stored on the account (survives reinstall and sign-out). */
export interface OnboardingState {
  eligible: boolean;
  startedAtUtc: string | null;
  finishedAtUtc: string | null;
}

const PATH = '/api/onboarding';

export const onboardingQueryKey = (userId: string) => ['onboarding', userId] as const;

export function getOnboardingState(signal?: AbortSignal): Promise<OnboardingState> {
  return api.get<OnboardingState>(PATH, { signal });
}

export function startOnboarding(): Promise<OnboardingState> {
  return api.post<OnboardingState>(`${PATH}/start`, {});
}

export function finishOnboarding(): Promise<OnboardingState> {
  return api.post<OnboardingState>(`${PATH}/finish`, {});
}

/**
 * Asked once per session. A server without onboarding (404) or any failure counts as
 * "not eligible": the flow is a bonus and must never block the app.
 */
export function useOnboardingState() {
  const { user, isAuthenticated, isSessionRestored } = useAuth();
  const userId = user?.id ?? '';
  return useQuery({
    queryKey: onboardingQueryKey(userId),
    enabled: isSessionRestored && isAuthenticated && !!userId,
    queryFn: ({ signal }) => getOnboardingState(signal),
    staleTime: Infinity,
    retry: 1,
  });
}
