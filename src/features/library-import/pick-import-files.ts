import { File } from 'expo-file-system';
import type { ImportFilePayload } from './import-api';

export const MAX_IMPORT_FILES = 12;
const MAX_FILE_BYTES = 3_000_000;
/** The server reads at most 8 MB per request; escaping the text for JSON adds to the file size. */
const MAX_TOTAL_BYTES = 6_000_000;

/** Android file providers label exports inconsistently, so several types are accepted. */
const IMPORT_MIME_TYPES = [
  'text/csv',
  'text/comma-separated-values',
  'application/csv',
  'application/vnd.ms-excel',
  'text/plain',
  'application/json',
  'text/json',
  'application/zip',
  'application/x-zip-compressed',
  'application/octet-stream',
];

export class ImportFileError extends Error {
  constructor(readonly reason: 'tooLarge' | 'tooMany') {
    super(reason);
  }
}

function isZipName(name: string): boolean {
  return name.toLowerCase().endsWith('.zip');
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunk = 0x8000;
  for (let index = 0; index < bytes.length; index += chunk) {
    binary += String.fromCharCode(...bytes.subarray(index, index + chunk));
  }

  return btoa(binary);
}

/** Returns null when the user closes the picker. */
export async function pickImportFiles(): Promise<ImportFilePayload[] | null> {
  const picked = await File.pickFileAsync({ multipleFiles: true, mimeTypes: IMPORT_MIME_TYPES });
  if (picked.canceled) {
    return null;
  }

  if (picked.result.length > MAX_IMPORT_FILES) {
    throw new ImportFileError('tooMany');
  }

  if (picked.result.reduce((total, file) => total + file.size, 0) > MAX_TOTAL_BYTES) {
    throw new ImportFileError('tooLarge');
  }

  return Promise.all(
    picked.result.map(async (file) => {
      if (file.size > MAX_FILE_BYTES) {
        throw new ImportFileError('tooLarge');
      }

      if (isZipName(file.name)) {
        const bytes = await file.bytes();
        return {
          name: file.name,
          content: bytesToBase64(bytes),
          encoding: 'base64' as const,
        };
      }

      return { name: file.name, content: await file.text() };
    }),
  );
}

/** Netflix writes dates in the account locale; only the US writes the month first. */
export function prefersDayFirstDates(
  locale: string = new Intl.DateTimeFormat().resolvedOptions().locale,
): boolean {
  return locale !== 'en-US';
}
