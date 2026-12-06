import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState } from 'react-native';
import { PRODUCT_METRICS, type ProductMetricName } from '@/features/metrics/product-metric-types';
import { trackProductMetric } from '@/features/metrics/track-product-metric';
import {
  decideStoreReviewPrompt,
  isStoreReviewWatchMilestone,
  parseStoreReviewState,
  recordStoreReviewPrompt,
  STORE_REVIEW_COUNTED_KEYS_LIMIT,
  type StoreReviewState,
} from './store-review-policy';

export const STORE_REVIEW_STORAGE_KEY = 'movieapp.store-review';
/** Pause after a happy moment so the app's own animation or sheet can appear first. */
export const STORE_REVIEW_QUEUE_DELAY_MS = 1_500;
/** Repeated failures write the bad-experience time at most this often. */
const NEGATIVE_WRITE_INTERVAL_MS = 60_000;

export type StoreReviewMoment = 'watch_milestone' | 'import_completed' | 'achievement_unlocked';

const MOMENT_METRICS: Record<StoreReviewMoment, ProductMetricName> = {
  watch_milestone: PRODUCT_METRICS.storeReviewRequestedWatch,
  import_completed: PRODUCT_METRICS.storeReviewRequestedImport,
  achievement_unlocked: PRODUCT_METRICS.storeReviewRequestedAchievement,
};

interface StoreReviewModule {
  isAvailableAsync: () => Promise<boolean>;
  requestReview: () => Promise<void>;
}

function loadStoreReview(): StoreReviewModule | null {
  try {
    // Optional native module: absent in a dev client built before it was added.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('expo-store-review') as StoreReviewModule;
  } catch {
    return null;
  }
}

export function readAppVersion(): string | null {
  try {
    // Loaded on use: the query client imports this file, and unit tests load it without Expo.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const Constants = require('expo-constants').default as {
      expoConfig?: { version?: unknown } | null;
    };
    const version = Constants.expoConfig?.version;
    return typeof version === 'string' && version.trim() ? version.trim() : null;
  } catch {
    return null;
  }
}

// Every read-modify-write runs in this chain, so two watches marked at once both count.
let stateChain: Promise<unknown> = Promise.resolve();

function updateState<T>(
  change: (state: StoreReviewState) => { next: StoreReviewState | null; result: T },
): Promise<T> {
  const run = stateChain.then(async () => {
    const state = parseStoreReviewState(await AsyncStorage.getItem(STORE_REVIEW_STORAGE_KEY));
    const { next, result } = change(state);
    if (next) {
      await AsyncStorage.setItem(STORE_REVIEW_STORAGE_KEY, JSON.stringify(next));
    }
    return result;
  });
  stateChain = run.catch(() => undefined);
  return run;
}

let pending: StoreReviewMoment | null = null;
let timer: ReturnType<typeof setTimeout> | null = null;
let holds = 0;
let inFlight = false;
let lastNegativeWrite = 0;

function clearTimer(): void {
  if (timer) {
    clearTimeout(timer);
    timer = null;
  }
}

function schedule(): void {
  clearTimer();
  if (!pending || holds > 0) {
    return;
  }

  timer = setTimeout(() => {
    timer = null;
    const moment = pending;
    pending = null;
    if (moment) {
      void requestStoreReviewNow(moment);
    }
  }, STORE_REVIEW_QUEUE_DELAY_MS);
}

/**
 * Asks for a rating shortly after a happy moment. Waits while a sheet or celebration holds the
 * screen; the limits are checked only when the request actually runs.
 */
export function queueStoreReview(moment: StoreReviewMoment): void {
  pending = moment;
  schedule();
}

/** Keep the rating request back while something covers the screen. Returns the release function. */
export function holdStoreReview(): () => void {
  holds += 1;
  clearTimer();
  let released = false;

  return () => {
    if (released) {
      return;
    }
    released = true;
    holds = Math.max(0, holds - 1);
    schedule();
  };
}

/** Runs the request now if every limit allows it. Resolves true when the OS was asked. */
export async function requestStoreReviewNow(
  moment: StoreReviewMoment,
  now: Date = new Date(),
): Promise<boolean> {
  if (inFlight || AppState.currentState !== 'active') {
    return false;
  }
  inFlight = true;

  try {
    const StoreReview = loadStoreReview();
    if (!StoreReview || !(await StoreReview.isAvailableAsync())) {
      return false;
    }

    const version = readAppVersion();
    // Claim the slot before asking, so a crash or a second caller cannot ask twice.
    const claimed = await updateState((state) => {
      const decision = decideStoreReviewPrompt(state, version, now);
      if (decision !== 'allowed' || !version) {
        return { next: null, result: false };
      }
      return { next: recordStoreReviewPrompt(state, version, now), result: true };
    });
    if (!claimed) {
      return false;
    }

    await StoreReview.requestReview();
    // The OS does not say whether it showed the dialog; this counts the requests.
    trackProductMetric(MOMENT_METRICS[moment]);
    return true;
  } catch {
    return false;
  } finally {
    inFlight = false;
  }
}

/**
 * Counts one movie or episode marked watched and queues a request at a milestone. `key` names the
 * title (e.g. `movie:<id>`); a title already counted is not counted again.
 */
export function recordWatchForStoreReview(key: string): Promise<void> {
  return updateState((state) => {
    if (state.countedWatchKeys.includes(key)) {
      return { next: null, result: null };
    }
    const watchCount = state.watchCount + 1;
    const countedWatchKeys = [...state.countedWatchKeys, key].slice(
      -STORE_REVIEW_COUNTED_KEYS_LIMIT,
    );
    return { next: { ...state, watchCount, countedWatchKeys }, result: watchCount };
  })
    .then((watchCount) => {
      if (watchCount !== null && isStoreReviewWatchMilestone(watchCount)) {
        queueStoreReview('watch_milestone');
      }
    })
    .catch(() => undefined);
}

/** Remembers a failed request or error, so no rating request follows it soon. */
export function markStoreReviewNegativeExperience(now: Date = new Date()): void {
  // A dropped happy moment costs little; asking right after a failure costs a bad review.
  pending = null;
  clearTimer();
  if (now.getTime() - lastNegativeWrite < NEGATIVE_WRITE_INTERVAL_MS) {
    return;
  }
  lastNegativeWrite = now.getTime();
  void updateState((state) => ({
    next: { ...state, lastNegativeAt: now.toISOString() },
    result: undefined,
  })).catch(() => undefined);
}

export function resetStoreReviewRequestsForTests(): void {
  pending = null;
  clearTimer();
  holds = 0;
  inFlight = false;
  lastNegativeWrite = 0;
  stateChain = Promise.resolve();
}
