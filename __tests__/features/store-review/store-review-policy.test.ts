import {
  decideStoreReviewPrompt,
  INITIAL_STORE_REVIEW_STATE,
  isStoreReviewWatchMilestone,
  parseStoreReviewState,
  recordStoreReviewPrompt,
  STORE_REVIEW_LIMITS,
  type StoreReviewState,
} from '@/features/store-review/store-review-policy';

const DAY = 24 * 60 * 60 * 1000;
const now = new Date('2026-12-06T12:00:00.000Z');
const ago = (ms: number) => new Date(now.getTime() - ms).toISOString();

function state(overrides: Partial<StoreReviewState> = {}): StoreReviewState {
  return { ...INITIAL_STORE_REVIEW_STATE, ...overrides };
}

describe('store review policy', () => {
  it('allows the first request of a version', () => {
    expect(decideStoreReviewPrompt(state(), '1.2.3', now)).toBe('allowed');
  });

  it('asks once per app version', () => {
    const after = recordStoreReviewPrompt(state(), '1.2.3', now);
    expect(decideStoreReviewPrompt(after, '1.2.3', now)).toBe('version_limit');
    expect(decideStoreReviewPrompt(after, '1.3.0', now)).toBe('allowed');
  });

  it('asks at most three times in a rolling year', () => {
    const three = state({ promptedAt: [ago(300 * DAY), ago(200 * DAY), ago(10 * DAY)] });
    expect(decideStoreReviewPrompt(three, '2.0.0', now)).toBe('year_limit');

    const oneExpired = state({ promptedAt: [ago(366 * DAY), ago(200 * DAY), ago(10 * DAY)] });
    expect(decideStoreReviewPrompt(oneExpired, '2.0.0', now)).toBe('allowed');
    expect(STORE_REVIEW_LIMITS.maxPerYear).toBe(3);
  });

  it('waits three days after a bad experience', () => {
    expect(
      decideStoreReviewPrompt(state({ lastNegativeAt: ago(2 * DAY) }), '1.2.3', now),
    ).toBe('recent_negative');
    expect(
      decideStoreReviewPrompt(state({ lastNegativeAt: ago(3 * DAY + 1) }), '1.2.3', now),
    ).toBe('allowed');
  });

  it('stays quiet when the app version is unknown', () => {
    expect(decideStoreReviewPrompt(state(), null, now)).toBe('unknown_version');
    expect(decideStoreReviewPrompt(state(), '', now)).toBe('unknown_version');
  });

  it('drops prompts older than a year when it records a new one', () => {
    const after = recordStoreReviewPrompt(
      state({ promptedAt: [ago(400 * DAY), ago(30 * DAY)], promptedVersions: ['1.0.0'] }),
      '1.1.0',
      now,
    );
    expect(after.promptedAt).toEqual([ago(30 * DAY), now.toISOString()]);
    expect(after.promptedVersions).toEqual(['1.0.0', '1.1.0']);
  });

  it('marks milestones at 10, 25, 50 and 100 watches', () => {
    expect([9, 10, 11, 25, 50, 100, 101].map(isStoreReviewWatchMilestone)).toEqual([
      false,
      true,
      false,
      true,
      true,
      true,
      false,
    ]);
  });

  it('reads corrupt or partial storage without throwing', () => {
    expect(parseStoreReviewState(null)).toEqual(INITIAL_STORE_REVIEW_STATE);
    expect(parseStoreReviewState('{not json')).toEqual(INITIAL_STORE_REVIEW_STATE);
    expect(
      parseStoreReviewState(
        JSON.stringify({
          promptedAt: ['x', 4],
          watchCount: 'many',
          lastNegativeAt: 7,
          countedWatchKeys: ['movie:1', 2],
        }),
      ),
    ).toEqual({
      promptedAt: ['x'],
      promptedVersions: [],
      lastNegativeAt: null,
      watchCount: 0,
      countedWatchKeys: ['movie:1'],
    });
  });

  it('reads state written before counted titles were remembered', () => {
    expect(parseStoreReviewState(JSON.stringify({ watchCount: 12 })).countedWatchKeys).toEqual([]);
  });
});
