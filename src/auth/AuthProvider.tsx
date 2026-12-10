import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Platform } from 'react-native';
import { api } from '@/api/client';
import { isApiError } from '@/api/errors';
import {
  getCurrentUser,
  loginRequest,
  registerRequest,
  logoutRequest,
  refreshSessionRequest,
  resendVerificationRequest,
  socialAuthRequest,
  verifyEmailRequest,
} from './auth-api';
import { requestSocialIdentityToken } from './social-auth-service';
import type { SocialAuthProvider } from '@/models/api/auth';
import {
  getAccessToken,
  getRefreshToken,
  removeAccessToken,
  removeRefreshToken,
  saveAccessToken,
  saveRefreshToken,
} from './auth-storage';
import type { AuthContextValue } from './auth-types';
import type { UserProfile } from '@/models/api/auth';
import { queryClient } from '@/api/query-client';
import { clearUserQueryCache } from '@/features/profile/utils/clear-user-query-cache';
import { clearRecentSearchesForUser } from '@/features/search/recent-searches/recent-search-storage';
import {
  ensurePushDeviceRegisteredAsync,
  forgetKnownPushDeviceAsync,
  resetPushPermissionRequestState,
  unregisterKnownPushDeviceAsync,
} from '@/features/follows/services/push-device-service';
import { ensureAuthDeepLinkListener } from '@/auth/pending-auth-deep-link';
import { ensureAnonymousShareDeepLinkListener } from '@/auth/pending-anonymous-share-deep-link';
import { markHomePerfEvent } from '@/perf/home-cold-start-trace';

ensureAuthDeepLinkListener();
ensureAnonymousShareDeepLinkListener();

export const AuthContext = createContext<AuthContextValue | null>(null);

interface AuthProviderProps {
  children: ReactNode;
}

async function hydrateCurrentUser(
  endAuthenticatedSession: () => Promise<void>,
  refreshSession: () => Promise<boolean>,
  setUser: (profile: UserProfile | null) => void,
  isMounted: () => boolean,
) {
  try {
    const currentUser = await getCurrentUser();
    if (isMounted()) {
      setUser(currentUser);
    }
  } catch (error) {
    if (isApiError(error) && error.kind === 'unauthorized') {
      const refreshed = await refreshSession();
      if (refreshed) {
        try {
          const currentUser = await getCurrentUser();
          if (isMounted()) {
            setUser(currentUser);
          }
          return;
        } catch (retryError) {
          if (isApiError(retryError) && retryError.kind === 'unauthorized') {
            await endAuthenticatedSession();
            return;
          }
        }
      }

      await endAuthenticatedSession();
      return;
    }

    // Backend unavailable: keep token, proceed without blocking startup.
    if (isMounted()) {
      setUser(null);
    }
  }
}

const IS_WEB = Platform.OS === 'web';

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSessionRestored, setIsSessionRestored] = useState(false);
  const tokenRef = useRef<string | null>(null);
  const userIdRef = useRef<string | undefined>(undefined);

  const syncToken = useCallback((nextToken: string | null) => {
    tokenRef.current = nextToken;
    setToken(nextToken);
  }, []);

  useEffect(() => {
    userIdRef.current = user?.id;
  }, [user?.id]);

  const clearSession = useCallback(async () => {
    await removeAccessToken();
    await removeRefreshToken();
    syncToken(null);
    setUser(null);
  }, [syncToken]);

  const establishSession = useCallback(
    async (accessToken: string, refreshToken: string, profile: UserProfile) => {
      await saveAccessToken(accessToken);
      await saveRefreshToken(refreshToken);
      syncToken(accessToken);
      setUser(profile);
      markHomePerfEvent('session_established');
      void ensurePushDeviceRegisteredAsync({ allowPermissionRequest: false });
    },
    [syncToken],
  );

  const refreshSession = useCallback(async (): Promise<boolean> => {
    // On web the browser sends the HttpOnly refresh cookie itself, so there is no token to read.
    const storedRefreshToken = IS_WEB ? undefined : ((await getRefreshToken()) ?? undefined);
    if (!IS_WEB && !storedRefreshToken) {
      return false;
    }

    try {
      const response = await refreshSessionRequest({ refreshToken: storedRefreshToken });
      await establishSession(response.accessToken, response.refreshToken, response.user);
      return true;
    } catch {
      return false;
    }
  }, [establishSession]);

  const endAuthenticatedSession = useCallback(
    async (options?: { resetPushPermission?: boolean; accountDeleted?: boolean }) => {
      try {
        // A deleted account's push devices are removed server-side and its token is revoked.
        if (options?.accountDeleted) {
          await forgetKnownPushDeviceAsync();
        } else {
          await unregisterKnownPushDeviceAsync();
        }
      } catch {
        // Session teardown should continue even if push cleanup fails.
      }

      if (options?.resetPushPermission) {
        resetPushPermissionRequestState();
      }

      clearUserQueryCache(queryClient, userIdRef.current);
      await clearSession();
    },
    [clearSession],
  );

  const handleUnauthorized = useCallback(async () => {
    await endAuthenticatedSession();
  }, [endAuthenticatedSession]);

  useEffect(() => {
    api.setTokenGetter(() => tokenRef.current);
    api.setUnauthorizedHandler(() => handleUnauthorized());
    api.setSessionRefreshHandler(() => refreshSession());
  }, [handleUnauthorized, refreshSession]);

  useEffect(() => {
    let isMounted = true;

    async function bootstrapAuth() {
      let storedToken: string | null = null;

      try {
        if (IS_WEB) {
          // Older web builds kept the tokens in localStorage; remove them, then restore from the cookie.
          await removeAccessToken();
          await removeRefreshToken();
          const restored = await refreshSession();
          if (!restored && isMounted) {
            syncToken(null);
            setUser(null);
          }
          return;
        }

        storedToken = await getAccessToken();

        if (!storedToken) {
          if (isMounted) {
            syncToken(null);
            setUser(null);
            setIsSessionRestored(true);
          }
          return;
        }

        syncToken(storedToken);

        await hydrateCurrentUser(
          () => endAuthenticatedSession(),
          () => refreshSession(),
          (profile) => {
            if (isMounted) {
              setUser(profile);
            }
          },
          () => isMounted,
        );
      } finally {
        if (isMounted) {
          setIsSessionRestored(true);
          setIsLoading(false);
        }
      }
    }

    void bootstrapAuth();

    return () => {
      isMounted = false;
    };
  }, [clearSession, endAuthenticatedSession, refreshSession, syncToken]);

  const login = useCallback(
    async (email: string, password: string) => {
      const response = await loginRequest({ email, password });
      markHomePerfEvent('login_response');
      await establishSession(response.accessToken, response.refreshToken, response.user);
    },
    [establishSession],
  );

  const register = useCallback(
    async (email: string, password: string, displayName: string) => {
      await clearSession();
      const response = await registerRequest({ email, password, displayName });
      return {
        email: response.email,
        message: response.message,
      };
    },
    [clearSession],
  );

  const verifyEmail = useCallback(
    async (token: string) => {
      const response = await verifyEmailRequest({ token });
      await establishSession(response.accessToken, response.refreshToken, response.user);
    },
    [establishSession],
  );

  const resendVerification = useCallback(async (email: string) => {
    const response = await resendVerificationRequest({ email });
    return response.message;
  }, []);

  const signInWithSocial = useCallback(
    async (provider: SocialAuthProvider, providedIdentityToken?: string) => {
      const identityToken = providedIdentityToken ?? (await requestSocialIdentityToken(provider));
      const response = await socialAuthRequest({ provider, identityToken });
      await establishSession(response.accessToken, response.refreshToken, response.user);
    },
    [establishSession],
  );

  const logout = useCallback(async () => {
    const refreshToken = IS_WEB ? undefined : await getRefreshToken();
    if (IS_WEB || refreshToken) {
      try {
        await logoutRequest(refreshToken ?? undefined);
      } catch {
        // Local session teardown should continue even if revoke fails.
      }
    }

    await endAuthenticatedSession({ resetPushPermission: true });
  }, [endAuthenticatedSession]);

  const completeAccountDeletion = useCallback(async () => {
    const userId = user?.id;
    if (userId) {
      try {
        await clearRecentSearchesForUser(userId);
      } catch {
        // Account teardown should continue if local history cleanup fails.
      }
    }

    await endAuthenticatedSession({ resetPushPermission: true, accountDeleted: true });
  }, [endAuthenticatedSession, user]);

  const updateSession = useCallback(
    async (accessToken: string, refreshToken: string, profile: UserProfile) => {
      await establishSession(accessToken, refreshToken, profile);
    },
    [establishSession],
  );

  const refreshUser = useCallback(async () => {
    if (!tokenRef.current) {
      return;
    }

    const currentUser = await getCurrentUser();
    setUser(currentUser);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      isLoading,
      isAuthenticated: Boolean(token),
      isSessionRestored,
      login,
      register,
      verifyEmail,
      resendVerification,
      signInWithSocial,
      logout,
      completeAccountDeletion,
      refreshUser,
      updateSession,
    }),
    [
      user,
      token,
      isLoading,
      isSessionRestored,
      login,
      register,
      verifyEmail,
      resendVerification,
      signInWithSocial,
      logout,
      completeAccountDeletion,
      refreshUser,
      updateSession,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
