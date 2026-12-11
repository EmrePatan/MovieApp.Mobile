import { ApiError } from '@/api/errors';
import { i18n } from '@/i18n';
import {
  awardCategoryLabel,
  ballotProgress,
  canPick,
  describeAwardError,
  pickOutcome,
  pickShare,
  topPercent,
  withPick,
} from '@/features/award-league/award-league-logic';
import { category, detail, nominee } from './award-league-fixtures';

const t = i18n.t.bind(i18n);

describe('award league logic', () => {
  it('translates known category keys and falls back to the server name', () => {
    expect(awardCategoryLabel(t, { key: 'best-picture', name: 'ignored' })).toBe('Best Picture');
    expect(awardCategoryLabel(t, { key: 'cinematic-box-office-achievement', name: 'Cinematic and Box Office Achievement' }))
      .toBe('Cinematic and Box Office Achievement');
  });

  it('counts picked categories', () => {
    const categories = withPick(detail(), 'best-picture', 'a').categories;
    expect(ballotProgress(categories)).toEqual({ picked: 1, total: 2, complete: false });
    expect(ballotProgress(withPick({ ...detail(), categories }, 'best-actor', 'd').categories).complete).toBe(true);
    expect(ballotProgress([]).complete).toBe(false);
  });

  it('marks a pick right, missed, missing, or waiting', () => {
    const won = category('x', [nominee('a', { isWinner: true }), nominee('b', { isWinner: false })], { myNomineeId: 'a' });
    expect(pickOutcome(won, true)).toBe('correct');
    expect(pickOutcome({ ...won, myNomineeId: 'b' }, true)).toBe('incorrect');
    expect(pickOutcome({ ...won, myNomineeId: null }, true)).toBe('noPick');
    expect(pickOutcome(category('y', [nominee('a', { isWinner: false })]), true)).toBe('noWinner');
    expect(pickOutcome(won, false)).toBe('pending');
  });

  it('shows the split only once it is sent', () => {
    expect(pickShare(nominee('a', { pickCount: 1 }), 3)).toBe(33);
    expect(pickShare(nominee('a', { pickCount: 0 }), 0)).toBe(0);
    expect(pickShare(nominee('a'), null)).toBeNull();
  });

  it('turns a rank into a top percent between 1 and 100', () => {
    expect(topPercent({ rank: 1, playerCount: 1000 })).toBe(1);
    expect(topPercent({ rank: 51, playerCount: 1000 })).toBe(6);
    expect(topPercent({ rank: 4, playerCount: 4 })).toBe(100);
    expect(topPercent({ rank: 1, playerCount: 0 })).toBe(100);
  });

  it('allows picks only while open and before the lock instant', () => {
    const now = new Date('2027-03-14T22:59:59Z');
    expect(canPick({ status: 'open', predictionsLockAtUtc: '2027-03-14T23:00:00Z' }, now)).toBe(true);
    expect(canPick({ status: 'open', predictionsLockAtUtc: '2027-03-14T22:59:59Z' }, now)).toBe(false);
    expect(canPick({ status: 'locked', predictionsLockAtUtc: '2099-01-01T00:00:00Z' }, now)).toBe(false);
  });

  it('explains a locked ballot apart from other failures', () => {
    expect(describeAwardError(new ApiError({ kind: 'conflict', status: 409 }), t)).toBe('Picks for this ceremony are closed.');
    expect(describeAwardError(new ApiError({ kind: 'rate_limited', status: 429 }), t)).toContain('Too many changes');
    expect(describeAwardError(new Error('boom'), t)).toBe('Something went wrong. Try again.');
  });
});
