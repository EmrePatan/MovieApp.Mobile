import { useEffect, useRef } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/auth/useAuth';
import { getCurrentImportJob, type ImportJobStatus } from './import-api';
import { didImportJustFinish, importPollInterval } from './import-job-state';

export const IMPORT_JOB_QUERY_KEY = ['library-import', 'current'] as const;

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
  const previous = useRef<ImportJobStatus | undefined>(status);

  useEffect(() => {
    if (didImportJustFinish(previous.current, status)) {
      // Library, statistics and lists all changed.
      void queryClient.invalidateQueries({
        predicate: (cached) => cached.queryKey[0] !== IMPORT_JOB_QUERY_KEY[0],
      });
    }
    previous.current = status;
  }, [queryClient, status]);

  return query;
}
