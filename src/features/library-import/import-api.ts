import { api } from '@/api/client';

export type ImportJobStatus = 'matching' | 'awaitingConfirmation' | 'importing' | 'completed';

export type ImportMatchKind = 'movie' | 'show' | 'episode';

export interface ImportUnmatchedRow {
  id: string;
  title: string;
  year: number | null;
  seasonNumber: number | null;
  episodeTitle: string | null;
}

export interface ImportReadyRow {
  id: string;
  title: string;
  year: number | null;
  seasonNumber: number | null;
  episodeTitle: string | null;
  matchKind: ImportMatchKind;
  matchTitle: string;
  matchYear: number | null;
  matchExternalId: string;
  matchSeasonNumber: number | null;
  matchEpisodeNumber: number | null;
  yearMismatch: boolean;
}

export interface ImportMatchCandidate {
  kind: ImportMatchKind;
  externalId: string;
  title: string;
  year: number | null;
}

export interface ImportJob {
  id: string;
  status: ImportJobStatus;
  /** Rows the current step works on, and how many of them are done. */
  total: number;
  processed: number;
  /** Rows still waiting to be matched. */
  pending: number;
  /** Rows found and waiting to be imported. */
  ready: number;
  imported: number;
  alreadyInLibrary: number;
  failed: number;
  skipped: number;
  /** Matched rows the user left out before confirm. */
  rejected: number;
  addedWatched: number;
  addedRatings: number;
  addedToWatchlist: number;
  /** All unmatched rows; `notFoundRows` lists only the first ones. */
  notFound: number;
  notFoundRows: ImportUnmatchedRow[];
  /** First matched rows for preview; full count is `ready`. */
  readyRows: ImportReadyRow[];
}

export interface ImportFilePayload {
  name: string;
  content: string;
  /** Set for binary Trakt ZIP uploads. */
  encoding?: 'base64';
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

export function confirmImportJob(jobId: string, excludeRowIds?: string[]): Promise<ImportJob> {
  return api.post<ImportJob>(`${PATH}/${jobId}/confirm`, {
    excludeRowIds: excludeRowIds?.length ? excludeRowIds : null,
  });
}

export function retryImportJob(jobId: string): Promise<ImportJob> {
  return api.post<ImportJob>(`${PATH}/${jobId}/retry`);
}

export function searchImportRowMatches(
  jobId: string,
  rowId: string,
  query?: string,
): Promise<ImportMatchCandidate[]> {
  return api
    .post<{ candidates: ImportMatchCandidate[] }>(`${PATH}/${jobId}/rows/${rowId}/search`, {
      query: query?.trim() ? query.trim() : null,
    })
    .then((response) => response.candidates);
}

export function setImportRowMatch(
  jobId: string,
  rowId: string,
  candidate: ImportMatchCandidate,
): Promise<ImportJob> {
  return api.post<ImportJob>(`${PATH}/${jobId}/rows/${rowId}/match`, {
    kind: candidate.kind,
    externalId: candidate.externalId,
    title: candidate.title,
    year: candidate.year,
  });
}

/** Cancels a running job or dismisses a finished one. What was imported stays. */
export function deleteImportJob(jobId: string): Promise<void> {
  return api.delete(`${PATH}/${jobId}`);
}
