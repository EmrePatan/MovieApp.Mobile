import { useCallback, useEffect, useRef, useState } from 'react';
import { BackHandler, Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { AppButton } from '@/components/buttons/AppButton';
import { AppText } from '@/components/common/AppText';
import { Screen } from '@/components/common/Screen';
import { useAuth } from '@/auth/useAuth';
import { markLibraryImportIntroSeen } from '@/features/library-import/library-import-intro-storage';
import { PRODUCT_METRICS, type ProductMetricName } from '@/features/metrics/product-metric-types';
import { invalidateRecommendationQueries } from '@/features/recommendations/utils/invalidate-recommendation-queries';
import { getRegionLabel } from '@/features/regions/region-options';
import { useRegionalPreference } from '@/features/regions/hooks/useRegionalPreference';
import { useWatchPlatforms } from '@/features/watch-platforms/watch-platforms';
import { WatchPlatformPicker } from '@/features/watch-platforms/WatchPlatformPicker';
import { colors } from '@/theme/colors';
import { glass } from '@/theme/glass';
import { borderRadius, spacing } from '@/theme/spacing';
import { finishOnboarding, onboardingQueryKey, startOnboarding } from './onboarding-api';
import {
  clearOnboardingProgress,
  readOnboardingProgress,
  saveOnboardingStep,
  trackOnboardingMetricOnce,
  type OnboardingStep,
} from './onboarding-progress';
import {
  ONBOARDING_MIN_RATINGS,
  ONBOARDING_TARGET_RATINGS,
  OnboardingRateStep,
} from './OnboardingRateStep';

type FinishReason = 'completed' | 'import' | 'skippedAll';

const STEP_NUMBER: Record<OnboardingStep, number> = { platforms: 1, taste: 2, rate: 2 };
const STEP_COUNT = 2;
/** The buttons stay above the grid; only the first rows show until "show more". */
const ONBOARDING_PLATFORMS_FIRST_SHOWN = 9;

/**
 * Short, skippable first-run flow for new accounts: streaming platforms, then
 * rate a few films or import a library. Each step and the whole flow can be skipped.
 */
export function OnboardingScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { region } = useRegionalPreference();
  const platforms = useWatchPlatforms();
  const userId = user?.id ?? '';
  const [step, setStep] = useState<OnboardingStep | null>(null);
  const [ratedCount, setRatedCount] = useState(0);
  const [finishing, setFinishing] = useState(false);
  const finishingRef = useRef(false);

  const track = useCallback(
    (metric: ProductMetricName) => {
      if (userId) {
        void trackOnboardingMetricOnce(userId, metric);
      }
    },
    [userId],
  );

  useEffect(() => {
    if (!userId) {
      return;
    }

    let cancelled = false;
    void readOnboardingProgress(userId).then((progress) => {
      if (!cancelled) {
        setStep(progress.step);
      }
    });
    track(PRODUCT_METRICS.onboardingStarted);
    // Server keeps the first start; a failure only means a half-done flow is not resumed.
    void startOnboarding().catch(() => undefined);

    return () => {
      cancelled = true;
    };
  }, [track, userId]);

  const goTo = useCallback(
    (next: OnboardingStep) => {
      setStep(next);
      if (userId) {
        void saveOnboardingStep(userId, next);
      }
    },
    [userId],
  );

  const finish = useCallback(
    async (reason: FinishReason) => {
      if (finishingRef.current || !userId) {
        return;
      }

      finishingRef.current = true;
      setFinishing(true);
      track(reason === 'skippedAll' ? PRODUCT_METRICS.onboardingSkippedAll : PRODUCT_METRICS.onboardingCompleted);

      // The flow already offered Import; the one-time import tip must not follow it.
      await markLibraryImportIntroSeen(userId);
      try {
        const state = await finishOnboarding();
        queryClient.setQueryData(onboardingQueryKey(userId), state);
        await clearOnboardingProgress(userId);
      } catch {
        // Not saved: the server still has the flow as started, so it returns next launch.
        queryClient.setQueryData(onboardingQueryKey(userId), {
          eligible: false,
          startedAtUtc: null,
          finishedAtUtc: null,
        });
      }

      invalidateRecommendationQueries(queryClient);
      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace('/(tabs)/home');
      }

      if (reason === 'import') {
        router.push('/profile/import');
      }
    },
    [queryClient, router, track, userId],
  );

  // Android back leaves the flow for this session only; it comes back on the next launch.
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (step === 'rate') {
        goTo('taste');
        return true;
      }
      return false;
    });
    return () => subscription.remove();
  }, [goTo, step]);

  const selectedPlatformCount = platforms.data?.providerIds.length ?? 0;

  const leavePlatforms = (skipped: boolean) => {
    track(
      skipped || selectedPlatformCount === 0
        ? PRODUCT_METRICS.onboardingPlatformsSkipped
        : PRODUCT_METRICS.onboardingPlatformsSaved,
    );
    goTo('taste');
  };

  if (!step) {
    return <Screen>{null}</Screen>;
  }

  return (
    <Screen scrollable>
      <View style={styles.topBar}>
        <AppText variant="caption" muted testID="onboarding-progress">
          {t('onboarding.stepOf', { step: STEP_NUMBER[step], total: STEP_COUNT })}
        </AppText>
        <Pressable
          accessibilityRole="button"
          disabled={finishing}
          onPress={() => void finish('skippedAll')}
          hitSlop={12}
          testID="onboarding-skip-all"
        >
          <AppText style={styles.link}>{t('onboarding.skipAll')}</AppText>
        </Pressable>
      </View>

      {step === 'platforms' ? (
        <View style={styles.section}>
          <View style={styles.header}>
            <AppText variant="title" accessibilityRole="header">
              {t('onboarding.platforms.title')}
            </AppText>
            <AppText variant="bodySmall" muted>
              {t('onboarding.platforms.body', { region: getRegionLabel(region) })}
            </AppText>
          </View>
          <View style={styles.actions}>
            <AppButton
              title={
                selectedPlatformCount > 0
                  ? t('onboarding.continue')
                  : t('onboarding.platforms.none')
              }
              onPress={() => leavePlatforms(false)}
              testID="onboarding-platforms-continue"
            />
            <AppButton
              title={t('onboarding.skip')}
              variant="secondary"
              onPress={() => leavePlatforms(true)}
              testID="onboarding-platforms-skip"
            />
          </View>
          <WatchPlatformPicker
            initialCount={ONBOARDING_PLATFORMS_FIRST_SHOWN}
            moreLabel={t('onboarding.platforms.more')}
          />
        </View>
      ) : null}

      {step === 'taste' ? (
        <View style={styles.section}>
          <View style={styles.header}>
            <AppText variant="title" accessibilityRole="header">
              {t('onboarding.taste.title')}
            </AppText>
            <AppText variant="bodySmall" muted>
              {t('onboarding.taste.body')}
            </AppText>
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={() => goTo('rate')}
            style={styles.choice}
            testID="onboarding-taste-rate"
          >
            <Ionicons name="star-outline" size={24} color={colors.accent} />
            <View style={styles.choiceText}>
              <AppText style={styles.choiceTitle}>
                {t('onboarding.taste.rateTitle', { target: ONBOARDING_TARGET_RATINGS })}
              </AppText>
              <AppText variant="bodySmall" muted>
                {t('onboarding.taste.rateBody')}
              </AppText>
            </View>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            disabled={finishing}
            onPress={() => {
              track(PRODUCT_METRICS.onboardingTasteImport);
              void finish('import');
            }}
            style={styles.choice}
            testID="onboarding-taste-import"
          >
            <Ionicons name="cloud-download-outline" size={24} color={colors.accent} />
            <View style={styles.choiceText}>
              <AppText style={styles.choiceTitle}>{t('onboarding.taste.importTitle')}</AppText>
              <AppText variant="bodySmall" muted>
                {t('onboarding.taste.importBody')}
              </AppText>
            </View>
          </Pressable>
          <View style={styles.actions}>
            <AppButton
              title={t('onboarding.taste.later')}
              variant="secondary"
              loading={finishing}
              onPress={() => {
                track(PRODUCT_METRICS.onboardingTasteSkipped);
                void finish('completed');
              }}
              testID="onboarding-taste-skip"
            />
            <Pressable accessibilityRole="button" onPress={() => goTo('platforms')}>
              <AppText style={[styles.link, styles.back]}>{t('onboarding.back')}</AppText>
            </Pressable>
          </View>
        </View>
      ) : null}

      {step === 'rate' ? (
        <View style={styles.section}>
          <View style={styles.header}>
            <AppText variant="title" accessibilityRole="header">
              {t('onboarding.rate.title')}
            </AppText>
            <AppText variant="bodySmall" muted>
              {t('onboarding.rate.body', { min: ONBOARDING_MIN_RATINGS })}
            </AppText>
            <AppText style={styles.counter} testID="onboarding-rate-count">
              {t('onboarding.rate.count', { rated: ratedCount, target: ONBOARDING_TARGET_RATINGS })}
            </AppText>
          </View>
          <View style={styles.actions}>
            <AppButton
              title={t('onboarding.rate.done')}
              disabled={ratedCount === 0}
              loading={finishing}
              onPress={() => {
                track(PRODUCT_METRICS.onboardingTasteRated);
                void finish('completed');
              }}
              testID="onboarding-rate-done"
            />
            <AppButton
              title={t('onboarding.skip')}
              variant="secondary"
              disabled={finishing}
              onPress={() => {
                track(
                  ratedCount > 0
                    ? PRODUCT_METRICS.onboardingTasteRated
                    : PRODUCT_METRICS.onboardingTasteSkipped,
                );
                void finish('completed');
              }}
              testID="onboarding-rate-skip"
            />
          </View>
          <OnboardingRateStep onRatedCountChange={setRatedCount} />
          <Pressable accessibilityRole="button" onPress={() => goTo('taste')}>
            <AppText style={[styles.link, styles.back]}>{t('onboarding.back')}</AppText>
          </Pressable>
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  section: { gap: spacing.lg, paddingBottom: spacing.xl },
  header: { gap: spacing.sm },
  actions: { gap: spacing.sm },
  choice: {
    flexDirection: 'row',
    gap: spacing.md,
    alignItems: 'center',
    padding: spacing.lg,
    borderRadius: borderRadius.lg,
    backgroundColor: glass.panel,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: glass.hairline,
  },
  choiceText: { flex: 1, gap: spacing.xs },
  choiceTitle: { color: colors.textPrimary, fontWeight: '600' },
  counter: { color: colors.accent, fontWeight: '600' },
  link: { color: colors.accent, fontWeight: '600' },
  back: { textAlign: 'center', paddingVertical: spacing.sm },
});
