/** Same alphabet as the server: no 0/O/1/I/L, so a code read off a screen cannot be misread. */
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const INVITE_CODE_LENGTH = 8;

export type InviteKind = 'room' | 'watchlist' | 'profile';

export const INVITE_KINDS: readonly InviteKind[] = ['room', 'watchlist', 'profile'];

export function isInviteKind(value: unknown): value is InviteKind {
  return typeof value === 'string' && (INVITE_KINDS as readonly string[]).includes(value);
}

/** Upper-cases and drops dashes and spaces; null when the result cannot be a code. */
export function normalizeInviteCode(raw: string | null | undefined): string | null {
  if (!raw || raw.length > 32) {
    return null;
  }

  const cleaned = raw.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
  if (cleaned.length !== INVITE_CODE_LENGTH) {
    return null;
  }

  return [...cleaned].every((character) => ALPHABET.includes(character)) ? cleaned : null;
}

/** "ABCD2345" reads easier as "ABCD-2345". */
export function formatInviteCode(code: string): string {
  return code.length === INVITE_CODE_LENGTH ? `${code.slice(0, 4)}-${code.slice(4)}` : code;
}

/** Keeps what the person typed readable while it is still being typed. */
export function formatInviteCodeInput(raw: string): string {
  const cleaned = raw.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, INVITE_CODE_LENGTH);
  return cleaned.length > 4 ? `${cleaned.slice(0, 4)}-${cleaned.slice(4)}` : cleaned;
}

const JOIN_PATH_PATTERN = /^\/join\/([A-Za-z0-9-]{8,12})(?:\/?$|[?#])/;

/** `https://…/join/CODE` and `movieapp://join/CODE` carry a code; anything else returns null. */
export function extractInviteCodeFromUrl(pathOrUrl: string | null | undefined): string | null {
  const trimmed = pathOrUrl?.trim();
  if (!trimmed) {
    return null;
  }

  let path: string;
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      path = new URL(trimmed).pathname;
    } catch {
      return null;
    }
  } else {
    const withoutScheme = trimmed.replace(/^[a-z][a-z0-9+.-]*:\/\//i, '');
    path = withoutScheme.startsWith('/') ? withoutScheme : `/${withoutScheme}`;
  }

  return normalizeInviteCode(path.match(JOIN_PATH_PATTERN)?.[1]);
}

/** The code the Play install referrer carries: `utm_…&invite=CODE`. */
export function extractInviteCodeFromReferrer(referrer: string | null | undefined): string | null {
  if (!referrer) {
    return null;
  }

  for (const part of referrer.split('&')) {
    const [key, value] = part.split('=');
    if (key === 'invite' && value) {
      try {
        return normalizeInviteCode(decodeURIComponent(value));
      } catch {
        return null;
      }
    }
  }

  return null;
}
