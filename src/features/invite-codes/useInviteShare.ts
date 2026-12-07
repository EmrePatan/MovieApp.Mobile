import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { shareInviteMessage } from '@/features/watch-together/share-invite';
import { createInviteCode } from './api/invite-codes-api';
import type { InviteKind } from './invite-code';
import { buildInviteShare } from './invite-links';
import { trackInviteSent } from './invite-metrics';

export type InviteShareResult =
  | { status: 'shared' }
  /** The system share sheet is not available here; show the link and code to copy by hand. */
  | { status: 'manual'; link: string; code: string }
  | { status: 'failed' };

interface ShareOptions {
  /** Room token, watchlist id; null for "follow me". */
  target: string | null;
  /** For rooms: the existing room link, which the code is attached to. */
  roomUrl?: string | null;
}

/**
 * Makes (or reuses) the code of an invite and opens the share sheet with a personal message.
 * A room still shares its plain link when no code could be made, so a bad connection never blocks it.
 */
export function useInviteShare(kind: InviteKind) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);

  const share = useCallback(
    async ({ target, roomUrl }: ShareOptions): Promise<InviteShareResult> => {
      setBusy(true);
      try {
        let code: string | null = null;
        try {
          code = (await createInviteCode(kind, target)).code;
        } catch {
          if (kind !== 'room' || !roomUrl) {
            return { status: 'failed' };
          }
        }

        const { link, codeText } = code
          ? buildInviteShare(kind, code, roomUrl)
          : { link: roomUrl ?? '', codeText: '' };
        const key = code ? `inviteCodes.share.${kind}` : 'watchTogether.shareMessage';
        const message = t(key, { link, url: link, code: codeText });

        const opened = await shareInviteMessage(message);
        if (!opened) {
          return { status: 'manual', link, code: codeText };
        }

        trackInviteSent(kind);
        return { status: 'shared' };
      } finally {
        setBusy(false);
      }
    },
    [kind, t],
  );

  return { share, busy };
}
