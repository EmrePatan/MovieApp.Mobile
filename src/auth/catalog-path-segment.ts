import { isValidGuid } from '@/features/details/shared/routes';

/**
 * Web catalog pages use a readable path segment: `interstellar-2014-<id22>`, where `<id22>` is the catalog
 * GUID as 22 base64url characters (the .NET `Guid.ToByteArray()` byte order). Old links carry the bare GUID.
 * The slug and year are cosmetic: the id is always the last 22 characters.
 * Keep in sync with the backend `CatalogPathSegment`.
 */
const ENCODED_ID_LENGTH = 22;
const BASE64URL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

function decodeEncodedId(encoded: string): string | null {
  if (encoded.length !== ENCODED_ID_LENGTH) {
    return null;
  }

  const bytes: number[] = [];
  let buffer = 0;
  let bits = 0;
  for (const char of encoded) {
    const value = BASE64URL.indexOf(char);
    if (value < 0) {
      return null;
    }

    buffer = (buffer << 6) | value;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      bytes.push((buffer >> bits) & 0xff);
      buffer &= (1 << bits) - 1;
    }
  }

  if (bytes.length !== 16) {
    return null;
  }

  const hex = (index: number) => bytes[index]!.toString(16).padStart(2, '0');
  // Guid.ToByteArray(): the first three groups are little-endian.
  return [
    `${hex(3)}${hex(2)}${hex(1)}${hex(0)}`,
    `${hex(5)}${hex(4)}`,
    `${hex(7)}${hex(6)}`,
    `${hex(8)}${hex(9)}`,
    `${hex(10)}${hex(11)}${hex(12)}${hex(13)}${hex(14)}${hex(15)}`,
  ].join('-');
}

/** Returns the catalog GUID for a bare GUID or a readable `slug-year-id22` segment, otherwise null. */
export function parseCatalogPathSegment(segment: string): string | null {
  if (isValidGuid(segment)) {
    return segment;
  }

  if (segment.length < ENCODED_ID_LENGTH) {
    return null;
  }

  if (segment.length > ENCODED_ID_LENGTH && segment[segment.length - ENCODED_ID_LENGTH - 1] !== '-') {
    return null;
  }

  const guid = decodeEncodedId(segment.slice(-ENCODED_ID_LENGTH));
  return guid && isValidGuid(guid) ? guid : null;
}
