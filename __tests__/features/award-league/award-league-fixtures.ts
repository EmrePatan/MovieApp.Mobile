import type { AwardCategory, AwardEventDetail, AwardNominee } from '@/features/award-league/types';

export function nominee(id: string, overrides: Partial<AwardNominee> = {}): AwardNominee {
  return {
    id,
    displayName: `Nominee ${id}`,
    subtitle: null,
    movieId: null,
    tvShowId: null,
    personId: null,
    forWorkMovieId: null,
    forWorkTvShowId: null,
    posterPath: null,
    profilePath: null,
    isWinner: null,
    pickCount: null,
    ...overrides,
  };
}

export function category(key: string, nominees: AwardNominee[], overrides: Partial<AwardCategory> = {}): AwardCategory {
  return { key, name: `Server ${key}`, points: 1, myNomineeId: null, totalPicks: null, nominees, ...overrides };
}

export function detail(overrides: Partial<AwardEventDetail> = {}): AwardEventDetail {
  return {
    slug: 'oscars-2027',
    name: '99th Academy Awards',
    status: 'open',
    ceremonyAtUtc: '2099-03-15T00:00:00Z',
    predictionsLockAtUtc: '2099-03-14T23:00:00Z',
    serverTimeUtc: '2026-12-11T00:00:00Z',
    categories: [
      category('best-picture', [nominee('a', { displayName: 'Film A' }), nominee('b', { displayName: 'Film B' })]),
      category('best-actor', [nominee('c', { displayName: 'Actor C', subtitle: 'Film A' }), nominee('d')]),
    ],
    myResult: null,
    ...overrides,
  };
}
