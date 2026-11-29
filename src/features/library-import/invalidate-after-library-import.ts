import type { QueryClient } from '@tanstack/react-query';
import { IMPORT_JOB_QUERY_KEY } from './import-job-state';

/** Library, stats and lists change when an import finishes. Keep the job query itself. */
export function invalidateCachesAfterLibraryImport(queryClient: QueryClient): Promise<void> {
  return queryClient.invalidateQueries({
    predicate: (cached) => cached.queryKey[0] !== IMPORT_JOB_QUERY_KEY[0],
  });
}
