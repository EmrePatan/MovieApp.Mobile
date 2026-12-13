/**
 * The API reads at most 1000 characters in a 2 KB body. Accented and non-Latin titles take up to
 * three bytes a character, so the app stays well under both.
 */
export const MAX_SHARE_TEXT_LENGTH = 600;

export interface SharedPayloadLike {
  value?: string | null;
  shareType?: string | null;
}

/** Joins the text and URL payloads of a share into one string; files and images are ignored. */
export function extractShareText(payloads: readonly SharedPayloadLike[] | null | undefined): string | null {
  const parts = (payloads ?? [])
    .filter((payload) => payload.shareType === 'text' || payload.shareType === 'url')
    .map((payload) => payload.value?.trim() ?? '')
    .filter((value) => value.length > 0);

  return normalizeShareText(parts.join('\n'));
}

/** Trims, caps the length and returns null for blank text. */
export function normalizeShareText(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  if (!trimmed) {
    return null;
  }

  return trimmed.length > MAX_SHARE_TEXT_LENGTH ? trimmed.slice(0, MAX_SHARE_TEXT_LENGTH) : trimmed;
}
