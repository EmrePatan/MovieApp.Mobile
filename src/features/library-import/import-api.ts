import { api } from '@/api/client';

export type ImportJobStatus = 'matching' | 'awaitingConfirmation' | 'importing' | 'completed';

export interface ImportUnmatchedRow {
  title: string;
  year: number | null;
  seasonNumber: number | null;
  episodeTitle: string | null;
}

export interface ImportJob {
  id: string;
  status: ImportJobStatus;
  /** Rows the current step works on, and how many of them are done. */
  total: number;
  processed: number;
  /** Rows found and waiting to be imported. */
  ready: number;
  imported: number;
  alreadyInLibrary: number;
  failed: number;
  skipped: number;
  addedWatched: number;
  addedRatings: number;
  addedToWatchlist: number;
  /** All unmatched rows; `notFoundRows` lists only the first ones. */
  notFound: number;
  notFoundRows: ImportUnmatchedRow[];
}

export interface ImportFilePayload {
  name: string;
  content: string;
}

const PATH = '/api/library-import/jobs';

export async function getCurrentImportJob(signal?: AbortSignal): Promise<ImportJob | null> {
  const response = await api.get<{ job: ImportJob | null }>(`${PATH}/current`, { signal });
  return response.job;
}

export function startImportJob(
  files: ImportFilePayload[],
  netflixDayFirst: boolean,
  language: string,
): Promise<ImportJob> {
  return api.post<ImportJob>(PATH, { files, netflixDayFirst, language });
}

export function confirmImportJob(jobId: string): Promise<ImportJob> {
  return api.post<ImportJob>(`${PATH}/${jobId}/confirm`);
}

export function retryImportJob(jobId: string): Promise<ImportJob> {
  return api.post<ImportJob>(`${PATH}/${jobId}/retry`);
}

/** Cancels a running job or dismisses a finished one. What was imported stays. */
export function deleteImportJob(jobId: string): Promise<void> {
  return api.delete(`${PATH}/${jobId}`);
}
