import { extractInviteCodeFromUrl } from '@/features/invite-codes/invite-code';

/** `https://…/join/CODE` and `movieapp://join/CODE` open the join screen of that code. */
export function resolveInviteDeepLinkRouterPath(pathOrUrl: string): string | null {
  const code = extractInviteCodeFromUrl(pathOrUrl);
  return code ? `/join/${code}` : null;
}
