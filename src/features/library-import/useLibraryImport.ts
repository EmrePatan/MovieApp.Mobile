import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/api/client';
import { isApiError } from '@/api/errors';
import {
  confirmImportJob,
  deleteImportJob,
  retryImportJob,
  searchImportRowMatches,
  setImportRowMatch,
  startImportJob,
  type ImportJob,
  type ImportMatchCandidate,
} from './import-api';
import { ImportFileError, pickImportFiles, prefersDayFirstDates } from './pick-import-files';
import { IMPORT_JOB_QUERY_KEY, useImportJob } from './useImportJob';

export type ImportErrorKey = 'tooLarge' | 'tooMany' | 'unrecognized' | 'busy' | 'generic';

export function toImportErrorKey(error: unknown): ImportErrorKey {
  if (error instanceof ImportFileError) {
    return error.reason;
  }

  if (isApiError(error)) {
    if (error.status === 400 || error.status === 413) {
      return error.status === 400 ? 'unrecognized' : 'tooLarge';
    }

    if (error.status === 409) {
      return 'busy';
    }
  }

  return 'generic';
}

/** The import screen: the server's job plus the actions the user can take on it. */
export function useLibraryImport() {
  const queryClient = useQueryClient();
  const jobQuery = useImportJob();
  const [error, setError] = useState<ImportErrorKey | null>(null);

  const store = async (job: ImportJob | null) => {
    // A poll already in flight must not bring back the older state.
    await queryClient.cancelQueries({ queryKey: IMPORT_JOB_QUERY_KEY });
    queryClient.setQueryData(IMPORT_JOB_QUERY_KEY, job);
  };

  const action = useMutation({
    mutationFn: async (run: () => Promise<ImportJob | null | undefined>) => run(),
    onMutate: () => setError(null),
    onSuccess: async (job) => {
      if (job !== undefined) {
        await store(job);
      }
    },
    onError: (failure) => {
      setError(toImportErrorKey(failure));
      void jobQuery.refetch();
    },
  });

  return {
    job: jobQuery.data ?? null,
    isLoading: jobQuery.isLoading,
    isLoadError: jobQuery.isError && jobQuery.data === undefined,
    reload: () => void jobQuery.refetch(),
    isBusy: action.isPending,
    error,
    chooseFiles: () =>
      action.mutate(async () => {
        const files = await pickImportFiles();
        if (!files) {
          return undefined;
        }

        const language = api.getAcceptLanguageTag()?.split(',')[0] ?? 'en-US';
        return startImportJob(files, prefersDayFirstDates(), language);
      }),
    confirm: (jobId: string, excludeRowIds?: string[]) =>
      action.mutate(() => confirmImportJob(jobId, excludeRowIds)),
    retry: (jobId: string) => action.mutate(() => retryImportJob(jobId)),
    rematch: (jobId: string, rowId: string, candidate: ImportMatchCandidate) =>
      action.mutate(() => setImportRowMatch(jobId, rowId, candidate)),
    searchMatches: (jobId: string, rowId: string, query?: string) =>
      searchImportRowMatches(jobId, rowId, query),
    remove: (jobId: string) =>
      action.mutate(async () => {
        await deleteImportJob(jobId);
        return null;
      }),
  };
}
