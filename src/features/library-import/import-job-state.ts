import type { ImportJob, ImportJobStatus, ImportUnmatchedRow } from './import-api';

export const IMPORT_JOB_POLL_MS = 3_000;

export function isImportRunning(status: ImportJobStatus | undefined): boolean {
  return status === 'matching' || status === 'importing';
}

/** Only a running job changes by itself; the other states wait for the user. */
export function importPollInterval(job: ImportJob | null | undefined): number | false {
  return isImportRunning(job?.status) ? IMPORT_JOB_POLL_MS : false;
}

/** True when the library changed while the app was watching. */
export function didImportJustFinish(
  previous: ImportJobStatus | undefined,
  next: ImportJobStatus | undefined,
): boolean {
  return previous === 'importing' && next === 'completed';
}

export function importProgressPercent(job: ImportJob): number {
  return job.total > 0 ? Math.min(100, Math.round((job.processed / job.total) * 100)) : 0;
}

export function describeUnmatchedRow(row: ImportUnmatchedRow): string {
  if (row.episodeTitle) {
    return `${row.title} · S${row.seasonNumber} · ${row.episodeTitle}`;
  }

  return row.year ? `${row.title} (${row.year})` : row.title;
}
