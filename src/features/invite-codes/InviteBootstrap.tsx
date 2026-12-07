import { useEffect, useRef } from 'react';
import { usePathname, useRouter } from 'expo-router';
import { useAuth } from '@/auth/useAuth';
import { peekPendingAnonymousShareDeepLinkPath } from '@/auth/pending-anonymous-share-deep-link';
import { captureInstallReferrerInvite } from './install-referrer';
import { buildJoinRoute } from './invite-routes';
import {
  hydratePendingInvite,
  usePendingInvite,
} from './pending-invite-store';

/**
 * Renders nothing. Two jobs, both after the app has started and never in front of sign-in:
 * 1. Read the saved invite and, on Android, the Play install referrer.
 * 2. Once signed in, open the join screen of a code that is still waiting (it survived a restart or the
 *    e-mail verification round trip). It does not run while a shared-link redirect is already on its way,
 *    so the cold-start sign-in path keeps a single owner.
 */
export function InviteBootstrap() {
  const { isAuthenticated, isLoading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const pending = usePendingInvite();
  const opened = useRef<string | null>(null);

  useEffect(() => {
    void hydratePendingInvite().then(() => captureInstallReferrerInvite());
  }, []);

  useEffect(() => {
    if (isLoading || !isAuthenticated || !pending) {
      return;
    }

    if (pathname.startsWith('/join') || peekPendingAnonymousShareDeepLinkPath() !== null) {
      return;
    }

    if (opened.current === pending.code) {
      return;
    }

    opened.current = pending.code;
    router.push(buildJoinRoute(pending.code, { confirm: pending.source === 'install_referrer' }));
  }, [isAuthenticated, isLoading, pathname, pending, router]);

  return null;
}
