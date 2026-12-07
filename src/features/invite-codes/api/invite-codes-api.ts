import { api } from '@/api/client';
import type { InviteKind } from '../invite-code';

export interface InviteCodeCreated {
  code: string;
  kind: InviteKind;
  expiresAtUtc: string;
}

export interface InviteCodePreview {
  code: string;
  kind: InviteKind;
  inviterDisplayName: string | null;
  expiresAtUtc: string;
  roomToken: string | null;
}

export interface InviteCodeClaimed {
  kind: InviteKind;
  /** The room token, the watchlist id or the inviter's user id, by kind. */
  target: string;
  isFirstClaim: boolean;
}

export function buildInviteCodesPath(): string {
  return '/api/invite-codes';
}

export function buildInviteCodeClaimPath(code: string): string {
  return `/api/invite-codes/${encodeURIComponent(code)}/claim`;
}

export function buildPublicInviteCodePath(code: string): string {
  return `/api/public/invite-codes/${encodeURIComponent(code)}`;
}

export function createInviteCode(kind: InviteKind, target: string | null): Promise<InviteCodeCreated> {
  return api.post<InviteCodeCreated>(buildInviteCodesPath(), { kind, target });
}

/** No sign-in needed: it is what a person sees before they have an account. */
export function previewInviteCode(code: string, signal?: AbortSignal): Promise<InviteCodePreview> {
  return api.get<InviteCodePreview>(buildPublicInviteCodePath(code), { authenticated: false, signal });
}

export function claimInviteCode(code: string): Promise<InviteCodeClaimed> {
  return api.post<InviteCodeClaimed>(buildInviteCodeClaimPath(code), {});
}
