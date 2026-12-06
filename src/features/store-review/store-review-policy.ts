const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Limits for asking the OS for a store rating. Apple shows the dialog at most three times a year
 * anyway; these keep the app under that on its own and away from upset members.
 */
export const STORE_REVIEW_LIMITS = {
  maxPerYear: 3,
  yearMs: 365 * DAY_MS,
  maxPerVersion: 1,
  /** No prompt this soon after a failed request, timeout or server error. */
  negativeCooldownMs: 3 * DAY_MS,
} as const;

/** Member watch counts at which the app may ask for a rating. */
export const STORE_REVIEW_WATCH_MILESTONES = [10, 25, 50, 100] as const;

export interface StoreReviewState {
  /** ISO times the app asked for a rating, within the last year. */
  promptedAt: string[];
  /** App versions (marketing version, e.g. 1.4.0) the app already asked in. */
  promptedVersions: string[];
  /** ISO time of the last bad experience, or null. */
  lastNegativeAt: string | null;
  /**
   * Movies and single episodes marked watched on this install. Bulk marks (a season, a whole show,
   * "watched up to here") are not counted on purpose: they are catalogue upkeep, not a happy moment.
   */
  watchCount: number;
  /** Recently counted titles, so unmarking and marking the same one again does not count twice. */
  countedWatchKeys: string[];
}

/** How many counted titles are remembered; older ones drop off first. */
export const STORE_REVIEW_COUNTED_KEYS_LIMIT = 300;

export const INITIAL_STORE_REVIEW_STATE: StoreReviewState = {
  promptedAt: [],
  promptedVersions: [],
  lastNegativeAt: null,
  watchCount: 0,
  countedWatchKeys: [],
};

export type StoreReviewDecision =
  | 'allowed'
  | 'unknown_version'
  | 'version_limit'
  | 'year_limit'
  | 'recent_negative';

function promptsWithinYear(state: StoreReviewState, now: Date): string[] {
  const since = now.getTime() - STORE_REVIEW_LIMITS.yearMs;
  return state.promptedAt.filter((value) => {
    const time = Date.parse(value);
    return Number.isFinite(time) && time > since;
  });
}

export function decideStoreReviewPrompt(
  state: StoreReviewState,
  appVersion: string | null,
  now: Date,
): StoreReviewDecision {
  // Without a version the per-version limit cannot hold, so stay quiet.
  if (!appVersion) {
    return 'unknown_version';
  }

  const versionCount = state.promptedVersions.filter((version) => version === appVersion).length;
  if (versionCount >= STORE_REVIEW_LIMITS.maxPerVersion) {
    return 'version_limit';
  }

  if (promptsWithinYear(state, now).length >= STORE_REVIEW_LIMITS.maxPerYear) {
    return 'year_limit';
  }

  const lastNegative = state.lastNegativeAt ? Date.parse(state.lastNegativeAt) : Number.NaN;
  if (
    Number.isFinite(lastNegative) &&
    now.getTime() - lastNegative < STORE_REVIEW_LIMITS.negativeCooldownMs
  ) {
    return 'recent_negative';
  }

  return 'allowed';
}

/** The state after a prompt; old entries past a year are dropped so storage stays small. */
export function recordStoreReviewPrompt(
  state: StoreReviewState,
  appVersion: string,
  now: Date,
): StoreReviewState {
  return {
    ...state,
    promptedAt: [...promptsWithinYear(state, now), now.toISOString()],
    promptedVersions: [...state.promptedVersions.filter((v) => v !== appVersion), appVersion],
  };
}

export function isStoreReviewWatchMilestone(count: number): boolean {
  return (STORE_REVIEW_WATCH_MILESTONES as readonly number[]).includes(count);
}

/** Reads stored JSON defensively: a corrupt or older value falls back field by field. */
export function parseStoreReviewState(raw: string | null): StoreReviewState {
  if (!raw) {
    return INITIAL_STORE_REVIEW_STATE;
  }

  try {
    const value = JSON.parse(raw) as Partial<Record<keyof StoreReviewState, unknown>>;
    const strings = (input: unknown) =>
      Array.isArray(input) ? input.filter((item): item is string => typeof item === 'string') : [];
    return {
      promptedAt: strings(value.promptedAt),
      promptedVersions: strings(value.promptedVersions),
      lastNegativeAt: typeof value.lastNegativeAt === 'string' ? value.lastNegativeAt : null,
      watchCount:
        typeof value.watchCount === 'number' && Number.isFinite(value.watchCount)
          ? Math.max(0, Math.trunc(value.watchCount))
          : 0,
      countedWatchKeys: strings(value.countedWatchKeys).slice(-STORE_REVIEW_COUNTED_KEYS_LIMIT),
    };
  } catch {
    return INITIAL_STORE_REVIEW_STATE;
  }
}
