import { ApiError } from '@/api/errors';
import type { ImportJob } from '@/features/library-import/import-api';
import {
  countSelectedReady,
  describeReadyMatch,
  describeUnmatchedRow,
  didImportJustFinish,
  IMPORT_JOB_POLL_MS,
  importPollInterval,
  importProgressPercent,
} from '@/features/library-import/import-job-state';
import { ImportFileError } from '@/features/library-import/pick-import-files';
import { toImportErrorKey } from '@/features/library-import/useLibraryImport';
import { libraryImportStrings } from '@/i18n/locales/library-import';

jest.mock('expo-file-system', () => ({ File: {} }));

function job(overrides: Partial<ImportJob>): ImportJob {
  return {
    id: 'job',
    status: 'matching',
    total: 200,
    processed: 50,
    pending: 150,
    ready: 0,
    imported: 0,
    alreadyInLibrary: 0,
    failed: 0,
    skipped: 0,
    rejected: 0,
    addedWatched: 0,
    addedRatings: 0,
    addedToWatchlist: 0,
    notFound: 0,
    notFoundRows: [],
    readyRows: [],
    ...overrides,
  };
}

describe('import job state', () => {
  it('polls only while the server is working', () => {
    expect(importPollInterval(job({ status: 'matching' }))).toBe(IMPORT_JOB_POLL_MS);
    expect(importPollInterval(job({ status: 'importing' }))).toBe(IMPORT_JOB_POLL_MS);
    expect(importPollInterval(job({ status: 'awaitingConfirmation' }))).toBe(false);
    expect(importPollInterval(job({ status: 'completed' }))).toBe(false);
    expect(importPollInterval(null)).toBe(false);
  });

  it('refreshes the library only when it saw the import finish', () => {
    expect(didImportJustFinish('importing', 'completed')).toBe(true);
    expect(didImportJustFinish(undefined, 'completed')).toBe(false);
    expect(didImportJustFinish('completed', 'completed')).toBe(false);
  });

  it('reports progress without dividing by zero', () => {
    expect(importProgressPercent(job({}))).toBe(25);
    expect(importProgressPercent(job({ total: 0, processed: 0 }))).toBe(0);
  });

  it('describes unmatched films and episodes', () => {
    const base = {
      id: 'row',
      title: 'Dark',
      year: null,
      seasonNumber: null,
      episodeTitle: null,
    };
    expect(describeUnmatchedRow({ ...base, year: 2017 })).toBe('Dark (2017)');
    expect(describeUnmatchedRow({ ...base, seasonNumber: 1, episodeTitle: 'Secrets' })).toBe(
      'Dark · S1 · Secrets',
    );
  });

  it('counts selected ready rows after exclusions', () => {
    expect(countSelectedReady(5, new Set(['a', 'b']))).toBe(3);
    expect(countSelectedReady(1, new Set(['a', 'b']))).toBe(0);
  });

  it('describes the catalog match the user will import', () => {
    expect(
      describeReadyMatch({
        id: '1',
        title: 'Heat',
        year: 1995,
        seasonNumber: null,
        episodeTitle: null,
        matchKind: 'movie',
        matchTitle: 'Heat',
        matchYear: 1995,
        matchExternalId: 'x',
        matchSeasonNumber: null,
        matchEpisodeNumber: null,
        yearMismatch: false,
      }),
    ).toBe('Heat (1995)');
  });
});

describe('import errors', () => {
  it('maps failures to a message the user can act on', () => {
    const status = (value: number) => new ApiError({ kind: 'unknown', status: value });
    expect(toImportErrorKey(new ImportFileError('tooMany'))).toBe('tooMany');
    expect(toImportErrorKey(status(400))).toBe('unrecognized');
    expect(toImportErrorKey(status(409))).toBe('busy');
    expect(toImportErrorKey(status(413))).toBe('tooLarge');
    expect(toImportErrorKey(status(500))).toBe('generic');
  });
});

describe('library import strings', () => {
  it('has the same keys in every language', () => {
    const keys = Object.keys(libraryImportStrings.en).sort();
    for (const strings of Object.values(libraryImportStrings)) {
      expect(Object.keys(strings).sort()).toEqual(keys);
    }
  });
});
