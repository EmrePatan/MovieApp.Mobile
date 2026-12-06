import {
  clearOnboardingProgress,
  readOnboardingProgress,
  saveOnboardingStep,
  trackOnboardingMetricOnce,
} from '@/features/onboarding/onboarding-progress';
import { PRODUCT_METRICS } from '@/features/metrics/product-metric-types';
import { trackProductMetric } from '@/features/metrics/track-product-metric';

jest.mock('@/features/metrics/track-product-metric', () => ({
  trackProductMetric: jest.fn(),
}));

jest.mock('@react-native-async-storage/async-storage', () => {
  const memory = new Map<string, string>();
  return {
    __memory: memory,
    getItem: jest.fn(async (key: string) => memory.get(key) ?? null),
    setItem: jest.fn(async (key: string, value: string) => {
      memory.set(key, value);
    }),
  };
});

const asyncStorage = jest.requireMock('@react-native-async-storage/async-storage') as {
  __memory: Map<string, string>;
};
const trackMock = trackProductMetric as jest.Mock;

describe('onboarding progress', () => {
  beforeEach(() => {
    asyncStorage.__memory.clear();
    jest.clearAllMocks();
  });

  it('starts at platforms and remembers the step per account', async () => {
    expect((await readOnboardingProgress('user-a')).step).toBe('platforms');

    await saveOnboardingStep('user-a', 'rate');

    expect((await readOnboardingProgress('user-a')).step).toBe('rate');
    expect((await readOnboardingProgress('user-b')).step).toBe('platforms');
  });

  it('sends each funnel metric once, even when called at the same time', async () => {
    await Promise.all([
      trackOnboardingMetricOnce('user-a', PRODUCT_METRICS.onboardingStarted),
      trackOnboardingMetricOnce('user-a', PRODUCT_METRICS.onboardingStarted),
      trackOnboardingMetricOnce('user-a', PRODUCT_METRICS.onboardingPlatformsSaved),
    ]);
    await trackOnboardingMetricOnce('user-a', PRODUCT_METRICS.onboardingStarted);

    expect(trackMock.mock.calls).toEqual([
      [PRODUCT_METRICS.onboardingStarted],
      [PRODUCT_METRICS.onboardingPlatformsSaved],
    ]);
  });

  it('keeps the step when a metric is tracked right after a step change', async () => {
    await Promise.all([
      saveOnboardingStep('user-a', 'taste'),
      trackOnboardingMetricOnce('user-a', PRODUCT_METRICS.onboardingPlatformsSkipped),
    ]);

    const progress = await readOnboardingProgress('user-a');
    expect(progress.step).toBe('taste');
    expect(progress.trackedMetrics).toEqual([PRODUCT_METRICS.onboardingPlatformsSkipped]);
  });

  it('clears an account after the flow ends', async () => {
    await saveOnboardingStep('user-a', 'taste');
    await saveOnboardingStep('user-b', 'rate');

    await clearOnboardingProgress('user-a');

    expect((await readOnboardingProgress('user-a')).step).toBe('platforms');
    expect((await readOnboardingProgress('user-b')).step).toBe('rate');
  });

  it('falls back to the first step for broken stored data', async () => {
    asyncStorage.__memory.set(
      'movieapp.onboarding-progress',
      JSON.stringify({ 'user-a': { step: 'nope', trackedMetrics: 'x' } }),
    );
    expect(await readOnboardingProgress('user-a')).toEqual({ step: 'platforms', trackedMetrics: [] });

    asyncStorage.__memory.set('movieapp.onboarding-progress', '{not json');
    expect(await readOnboardingProgress('user-a')).toEqual({ step: 'platforms', trackedMetrics: [] });
  });
});
