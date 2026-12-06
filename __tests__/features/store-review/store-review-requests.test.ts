import { ApiError } from '@/api/errors';
import { trackProductMetric } from '@/features/metrics/track-product-metric';
import {
  noteErrorForStoreReview,
  noteQueryErrorForStoreReview,
} from '@/features/store-review/negative-experience';
import { STORE_REVIEW_COUNTED_KEYS_LIMIT } from '@/features/store-review/store-review-policy';
import {
  holdStoreReview,
  markStoreReviewNegativeExperience,
  queueStoreReview,
  recordWatchForStoreReview,
  requestStoreReviewNow,
  resetStoreReviewRequestsForTests,
  STORE_REVIEW_QUEUE_DELAY_MS,
  STORE_REVIEW_STORAGE_KEY,
} from '@/features/store-review/store-review-requests';

const mockStorage = new Map<string, string>();
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn((key: string) => Promise.resolve(mockStorage.get(key) ?? null)),
  setItem: jest.fn((key: string, value: string) => {
    mockStorage.set(key, value);
    return Promise.resolve();
  }),
}));

jest.mock('react-native', () => ({ AppState: { currentState: 'active' } }));
const mockAppState = (jest.requireMock('react-native') as { AppState: { currentState: string } })
  .AppState;

const mockVersion = { version: '1.2.3' as string | undefined };
jest.mock('expo-constants', () => ({
  __esModule: true,
  default: {
    get expoConfig() {
      return { version: mockVersion.version };
    },
  },
}));

const mockRequestReview = jest.fn(() => Promise.resolve());
const mockIsAvailable = jest.fn(() => Promise.resolve(true));
jest.mock('expo-store-review', () => ({
  isAvailableAsync: () => mockIsAvailable(),
  requestReview: () => mockRequestReview(),
}));

jest.mock('@/features/metrics/track-product-metric', () => ({ trackProductMetric: jest.fn() }));

function stored() {
  return JSON.parse(mockStorage.get(STORE_REVIEW_STORAGE_KEY) ?? '{}');
}

/** Lets queued promise chains (storage reads and writes) settle. */
async function settle() {
  for (let i = 0; i < 10; i += 1) {
    await Promise.resolve();
  }
}

beforeEach(() => {
  jest.useRealTimers();
  mockStorage.clear();
  mockRequestReview.mockClear();
  mockIsAvailable.mockClear();
  mockIsAvailable.mockImplementation(() => Promise.resolve(true));
  (trackProductMetric as jest.Mock).mockClear();
  mockAppState.currentState = 'active';
  mockVersion.version = '1.2.3';
  resetStoreReviewRequestsForTests();
});

describe('requestStoreReviewNow', () => {
  it('asks the OS, records the prompt and counts the metric for the moment', async () => {
    await expect(requestStoreReviewNow('import_completed')).resolves.toBe(true);

    expect(mockRequestReview).toHaveBeenCalledTimes(1);
    expect(trackProductMetric).toHaveBeenCalledWith('store_review_requested_import');
    expect(stored().promptedVersions).toEqual(['1.2.3']);
    expect(stored().promptedAt).toHaveLength(1);
  });

  it('asks only once in the same version, even when called twice at once', async () => {
    const results = await Promise.all([
      requestStoreReviewNow('achievement_unlocked'),
      requestStoreReviewNow('achievement_unlocked'),
    ]);
    await requestStoreReviewNow('watch_milestone');

    expect(results.filter(Boolean)).toHaveLength(1);
    expect(mockRequestReview).toHaveBeenCalledTimes(1);
  });

  it('asks again after an app update, up to three times a year', async () => {
    for (const version of ['1.0.0', '1.1.0', '1.2.0', '1.3.0']) {
      mockVersion.version = version;
      await requestStoreReviewNow('watch_milestone');
    }

    expect(mockRequestReview).toHaveBeenCalledTimes(3);
    expect(stored().promptedVersions).toEqual(['1.0.0', '1.1.0', '1.2.0']);
  });

  it('does not ask after a bad experience', async () => {
    noteErrorForStoreReview(new ApiError({ kind: 'server', status: 500 }));
    await settle();

    await expect(requestStoreReviewNow('import_completed')).resolves.toBe(false);
    expect(mockRequestReview).not.toHaveBeenCalled();
    expect(typeof stored().lastNegativeAt).toBe('string');
  });

  it('treats validation and not-found errors as normal flow', async () => {
    noteErrorForStoreReview(new ApiError({ kind: 'validation', status: 400 }));
    noteErrorForStoreReview(new ApiError({ kind: 'not_found', status: 404 }));
    noteErrorForStoreReview(new Error('plain'));
    await settle();

    await expect(requestStoreReviewNow('import_completed')).resolves.toBe(true);
  });

  it('stays quiet in the background, without the native module or version', async () => {
    mockAppState.currentState = 'background';
    await expect(requestStoreReviewNow('watch_milestone')).resolves.toBe(false);

    mockAppState.currentState = 'active';
    mockIsAvailable.mockImplementation(() => Promise.resolve(false));
    await expect(requestStoreReviewNow('watch_milestone')).resolves.toBe(false);

    mockIsAvailable.mockImplementation(() => Promise.resolve(true));
    mockVersion.version = undefined;
    await expect(requestStoreReviewNow('watch_milestone')).resolves.toBe(false);

    expect(mockRequestReview).not.toHaveBeenCalled();
    expect(trackProductMetric).not.toHaveBeenCalled();
  });

  it('does not count a metric when the OS request throws', async () => {
    mockRequestReview.mockImplementationOnce(() => Promise.reject(new Error('ERR_STORE_REVIEW_FAILED')));

    await expect(requestStoreReviewNow('watch_milestone')).resolves.toBe(false);
    expect(trackProductMetric).not.toHaveBeenCalled();
    // The slot stays used, so a broken native call cannot loop.
    expect(stored().promptedVersions).toEqual(['1.2.3']);
  });
});

describe('queue and holds', () => {
  it('waits for the delay, then asks', async () => {
    jest.useFakeTimers();
    queueStoreReview('import_completed');
    expect(mockRequestReview).not.toHaveBeenCalled();

    jest.advanceTimersByTime(STORE_REVIEW_QUEUE_DELAY_MS);
    await settle();
    expect(mockRequestReview).toHaveBeenCalledTimes(1);
  });

  it('waits while a sheet holds the screen and asks after it closes', async () => {
    jest.useFakeTimers();
    queueStoreReview('watch_milestone');
    const release = holdStoreReview();

    jest.advanceTimersByTime(STORE_REVIEW_QUEUE_DELAY_MS * 5);
    await settle();
    expect(mockRequestReview).not.toHaveBeenCalled();

    release();
    release();
    jest.advanceTimersByTime(STORE_REVIEW_QUEUE_DELAY_MS);
    await settle();
    expect(mockRequestReview).toHaveBeenCalledTimes(1);
  });

  it('drops a queued moment when an error happens before it runs', async () => {
    jest.useFakeTimers();
    queueStoreReview('import_completed');
    markStoreReviewNegativeExperience();

    jest.advanceTimersByTime(STORE_REVIEW_QUEUE_DELAY_MS * 2);
    await settle();
    expect(mockRequestReview).not.toHaveBeenCalled();
  });
});

describe('recordWatchForStoreReview', () => {
  it('counts every watch, also when marked at the same time, and queues at the 10th', async () => {
    jest.useFakeTimers();
    await Promise.all(
      Array.from({ length: 9 }, (_, index) => recordWatchForStoreReview(`movie:${index}`)),
    );
    expect(stored().watchCount).toBe(9);

    jest.advanceTimersByTime(STORE_REVIEW_QUEUE_DELAY_MS);
    await settle();
    expect(mockRequestReview).not.toHaveBeenCalled();

    await recordWatchForStoreReview('episode:9');
    expect(stored().watchCount).toBe(10);
    jest.advanceTimersByTime(STORE_REVIEW_QUEUE_DELAY_MS);
    await settle();
    expect(mockRequestReview).toHaveBeenCalledTimes(1);
    expect(trackProductMetric).toHaveBeenCalledWith('store_review_requested_watch');
  });

  it('does not count the same title again after unmarking and marking it', async () => {
    jest.useFakeTimers();
    for (let index = 0; index < 9; index += 1) {
      await recordWatchForStoreReview(`movie:${index}`);
    }
    // Toggling one title off and on repeatedly must not reach the 10th-watch milestone.
    await recordWatchForStoreReview('movie:3');
    await recordWatchForStoreReview('movie:3');

    expect(stored().watchCount).toBe(9);
    jest.advanceTimersByTime(STORE_REVIEW_QUEUE_DELAY_MS);
    await settle();
    expect(mockRequestReview).not.toHaveBeenCalled();
  });

  it('keeps only the most recent counted titles', async () => {
    for (let index = 0; index < STORE_REVIEW_COUNTED_KEYS_LIMIT + 5; index += 1) {
      await recordWatchForStoreReview(`movie:${index}`);
    }

    expect(stored().countedWatchKeys).toHaveLength(STORE_REVIEW_COUNTED_KEYS_LIMIT);
    expect(stored().countedWatchKeys[0]).toBe('movie:5');
    expect(stored().watchCount).toBe(STORE_REVIEW_COUNTED_KEYS_LIMIT + 5);
  });
});

describe('noteQueryErrorForStoreReview', () => {
  const serverError = new ApiError({ kind: 'server', status: 500 });

  it('ignores a failed background refresh that kept the old data', async () => {
    noteQueryErrorForStoreReview(serverError, { state: { data: { items: [] } } });
    await settle();

    expect(stored().lastNegativeAt).toBeUndefined();
    await expect(requestStoreReviewNow('import_completed')).resolves.toBe(true);
  });

  it('ignores loads that fail while the app is in the background', async () => {
    mockAppState.currentState = 'background';
    noteQueryErrorForStoreReview(serverError, { state: { data: undefined } });
    await settle();

    expect(stored().lastNegativeAt).toBeUndefined();
  });

  it('counts a first load the member saw fail', async () => {
    noteQueryErrorForStoreReview(serverError, { state: { data: undefined } });
    await settle();

    expect(typeof stored().lastNegativeAt).toBe('string');
    await expect(requestStoreReviewNow('import_completed')).resolves.toBe(false);
  });
});
