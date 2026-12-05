import { useEffect, useRef } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/auth/useAuth';
import { getCurrentImportJob, type ImportJobStatus } from './import-api';
import {
  didImportJustFinish,
  IMPORT_JOB_QUERY_KEY,
  importPollInterval,
} from './import-job-state';
import { invalidateCachesAfterLibraryImport } from './invalidate-after-library-import';
import { queueStoreReview } from '@/features/store-review/store-review-requests';

export { IMPORT_JOB_QUERY_KEY };

/** The server's import job for the signed-in user. Polls only while it is working. */
export function useImportJob() {
  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: IMPORT_JOB_QUERY_KEY,
    enabled: isAuthenticated,
    queryFn: ({ signal }) => getCurrentImportJob(signal),
    refetchInterval: (current) => importPollInterval(current.state.data),
  });

  const status = query.data?.status;
  const imported = query.data?.imported ?? 0;
  const previous = useRef<ImportJobStatus | undefined>(status);

  useEffect(() => {
    if (didImportJustFinish(previous.current, status)) {
      void invalidateCachesAfterLibraryImport(queryClient);
      if (imported > 0) {
        queueStoreReview('import_completed');
      }
    }
    previous.current = status;
  }, [imported, queryClient, status]);

  return query;
}
