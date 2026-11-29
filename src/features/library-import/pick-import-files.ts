import { File } from 'expo-file-system';
import { Platform } from 'react-native';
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

const WEB_ACCEPT =
  '.csv,.json,.zip,text/csv,application/json,application/zip,application/x-zip-compressed';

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

function assertWithinLimits(files: { name: string; size: number }[]): void {
  if (files.length > MAX_IMPORT_FILES) {
    throw new ImportFileError('tooMany');
  }

  if (files.reduce((total, file) => total + file.size, 0) > MAX_TOTAL_BYTES) {
    throw new ImportFileError('tooLarge');
  }

  for (const file of files) {
    if (file.size > MAX_FILE_BYTES) {
      throw new ImportFileError('tooLarge');
    }
  }
}

/**
 * expo-file-system's web stub does not open a picker. Use a hidden input so
 * Expo web can upload the same CSV/ZIP exports as native.
 */
function pickImportFilesWeb(): Promise<ImportFilePayload[] | null> {
  return new Promise((resolve, reject) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.multiple = true;
    input.accept = WEB_ACCEPT;
    input.style.display = 'none';

    const cleanup = () => {
      input.remove();
    };

    input.addEventListener('change', () => {
      void (async () => {
        try {
          const list = input.files ? Array.from(input.files) : [];
          cleanup();
          if (list.length === 0) {
            resolve(null);
            return;
          }

          assertWithinLimits(list.map((file) => ({ name: file.name, size: file.size })));

          const payloads = await Promise.all(
            list.map(async (file) => {
              if (isZipName(file.name)) {
                const bytes = new Uint8Array(await file.arrayBuffer());
                return {
                  name: file.name,
                  content: bytesToBase64(bytes),
                  encoding: 'base64' as const,
                };
              }

              return { name: file.name, content: await file.text() };
            }),
          );
          resolve(payloads);
        } catch (error) {
          reject(error);
        }
      })();
    });

    input.addEventListener('cancel', () => {
      cleanup();
      resolve(null);
    });

    document.body.appendChild(input);
    input.click();
  });
}

/** Returns null when the user closes the picker. */
export async function pickImportFiles(): Promise<ImportFilePayload[] | null> {
  if (Platform.OS === 'web') {
    return pickImportFilesWeb();
  }

  const picked = await File.pickFileAsync({ multipleFiles: true, mimeTypes: IMPORT_MIME_TYPES });
  if (picked.canceled) {
    return null;
  }

  assertWithinLimits(picked.result.map((file) => ({ name: file.name, size: file.size })));

  return Promise.all(
    picked.result.map(async (file) => {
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
