import AsyncStorage from '@react-native-async-storage/async-storage';
import { trackProductMetric } from '@/features/metrics/track-product-metric';
import type { ProductMetricName } from '@/features/metrics/product-metric-types';

const STORAGE_KEY = 'movieapp.onboarding-progress';

export type OnboardingStep = 'platforms' | 'taste' | 'rate';

export interface OnboardingProgress {
  step: OnboardingStep;
  /** Funnel metrics already sent, so a resumed flow does not count a step twice. */
  trackedMetrics: ProductMetricName[];
}

type ProgressByUser = Record<string, OnboardingProgress>;

const INITIAL_PROGRESS: OnboardingProgress = { step: 'platforms', trackedMetrics: [] };
const STEPS: readonly OnboardingStep[] = ['platforms', 'taste', 'rate'];

// Writes run one after another so two quick updates cannot overwrite each other.
let queue: Promise<unknown> = Promise.resolve();

function enqueue<T>(task: () => Promise<T>): Promise<T> {
  const next = queue.then(task, task);
  queue = next.catch(() => undefined);
  return next;
}

async function readAll(): Promise<ProgressByUser> {
  try {
    const stored = await AsyncStorage.getItem(STORAGE_KEY);
    const parsed: unknown = stored ? JSON.parse(stored) : {};
    return parsed && typeof parsed === 'object' ? (parsed as ProgressByUser) : {};
  } catch {
    return {};
  }
}

function normalize(value: Partial<OnboardingProgress> | undefined): OnboardingProgress {
  return {
    step: value?.step && STEPS.includes(value.step) ? value.step : INITIAL_PROGRESS.step,
    trackedMetrics: Array.isArray(value?.trackedMetrics)
      ? value.trackedMetrics.filter((name): name is ProductMetricName => typeof name === 'string')
      : [],
  };
}

async function update(
  userId: string,
  change: (progress: OnboardingProgress) => OnboardingProgress | null,
): Promise<void> {
  const all = await readAll();
  const next = change(normalize(all[userId]));
  if (next) {
    all[userId] = next;
  } else {
    delete all[userId];
  }

  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(all));
  } catch {
    // Losing progress only means the flow restarts at the first step.
  }
}

export function readOnboardingProgress(userId: string): Promise<OnboardingProgress> {
  return enqueue(async () => normalize((await readAll())[userId]));
}

export function saveOnboardingStep(userId: string, step: OnboardingStep): Promise<void> {
  return enqueue(() => update(userId, (progress) => ({ ...progress, step })));
}

/** Sends a funnel metric at most once per account on this device. */
export function trackOnboardingMetricOnce(userId: string, metric: ProductMetricName): Promise<void> {
  return enqueue(() =>
    update(userId, (progress) => {
      if (progress.trackedMetrics.includes(metric)) {
        return progress;
      }

      trackProductMetric(metric);
      return { ...progress, trackedMetrics: [...progress.trackedMetrics, metric] };
    }),
  );
}

export function clearOnboardingProgress(userId: string): Promise<void> {
  return enqueue(() => update(userId, () => null));
}
