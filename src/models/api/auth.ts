export type { ProblemDetails } from '@/api/errors';

export interface UserProfile {
  id: string;
  email: string;
  userName: string;
  displayName: string;
  createdAt: string;
  effectiveAvatarUrl?: string | null;
}

export interface AuthResponse {
  accessToken: string;
  expiresAt: string;
  refreshToken: string;
  refreshTokenExpiresAt: string;
  user: UserProfile;
}

/** The web client sends no token: its refresh token lives in an HttpOnly cookie. */
export interface RefreshTokenRequest {
  refreshToken?: string;
}

export interface LogoutRequest {
  refreshToken?: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  displayName: string;
}

export interface RegisterResponse {
  email: string;
  requiresEmailVerification: boolean;
  message: string;
}

export interface VerifyEmailRequest {
  token: string;
}

export interface ResendVerificationRequest {
  email: string;
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface ResetPasswordRequest {
  token: string;
  newPassword: string;
}

export interface MessageResponse {
  message: string;
}

export type SocialAuthProvider = 'google' | 'apple';

export interface SocialAuthRequest {
  provider: SocialAuthProvider;
  identityToken: string;
}

export type CurrentUserResponse = UserProfile;
