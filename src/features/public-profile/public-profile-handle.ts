/**
 * Mirrors the backend rule (MovieApp.Domain PublicProfileHandle): 3-30 characters, lower-case
 * letters, digits and underscore, starting with a letter or digit. The handle is never taken
 * from the sign-in email.
 */
export const PUBLIC_HANDLE_MIN_LENGTH = 3;
export const PUBLIC_HANDLE_MAX_LENGTH = 30;

const PUBLIC_HANDLE_PATTERN = /^[a-z0-9][a-z0-9_]{2,29}$/;
const COMBINING_MARKS = /[̀-ͯ]/g;

export function normalizePublicHandle(raw: string): string {
  return raw.trim().toLowerCase();
}

export function isValidPublicHandle(raw: string): boolean {
  return PUBLIC_HANDLE_PATTERN.test(normalizePublicHandle(raw));
}

/** A starting suggestion from the display name (not the email). Returns '' when nothing usable is left. */
export function suggestPublicHandle(displayName: string | null | undefined): string {
  const base = (displayName ?? '')
    .replace(/ı/g, 'i')
    .replace(/İ/g, 'I')
    .normalize('NFKD')
    .replace(COMBINING_MARKS, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, PUBLIC_HANDLE_MAX_LENGTH);
  return base.length >= PUBLIC_HANDLE_MIN_LENGTH ? base : '';
}
