import { useImportJob } from './useImportJob';

/**
 * Keeps the import job query alive on every authenticated screen so a finish
 * while the user is away from Library still invalidates library caches.
 */
export function LibraryImportJobSync() {
  useImportJob();
  return null;
}
