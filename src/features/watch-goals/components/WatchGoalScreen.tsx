import { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { isApiError } from '@/api/errors';
import { AppButton } from '@/components/buttons/AppButton';
import { AppSwitch } from '@/components/common/AppSwitch';
import { AppText } from '@/components/common/AppText';
import { ErrorView } from '@/components/common/ErrorView';
import { Screen } from '@/components/common/Screen';
import { SegmentedPillTabs } from '@/components/common/SegmentedPillTabs';
import { DetailBackButton } from '@/features/details/shared/components/DetailScreenScaffold';
import { colors } from '@/theme/colors';
import { glass } from '@/theme/glass';
import { spacing } from '@/theme/spacing';
import {
  MOVIE_TARGET_MAX,
  MOVIE_TARGET_MIN,
  SHOW_TARGET_MAX,
  SHOW_TARGET_MIN,
  clampTarget,
  useDeleteWatchGoal,
  useSaveWatchGoal,
  useWatchGoal,
  type WatchGoalTargets,
} from '../watch-goals';
import { selectableGoalYears } from '../goal-season';
import { WatchGoalCard } from './WatchGoalCard';

const MOVIE_PRESETS = [12, 24, 52, 100, 200] as const;
const SHOW_PRESETS = [3, 5, 10, 20] as const;
const DEFAULT_MOVIE_TARGET = 52;
const DEFAULT_SHOW_TARGET = 5;

export function WatchGoalScreen() {
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ year?: string }>();
  const currentYear = new Date().getFullYear();
  const requestedYear = params.year ? Number.parseInt(params.year, 10) : undefined;
  const years = useMemo(
    () => selectableGoalYears(currentYear, Number.isFinite(requestedYear) ? requestedYear : undefined),
    [currentYear, requestedYear],
  );
  const [year, setYear] = useState<number>(
    requestedYear !== undefined && years.includes(requestedYear) ? requestedYear : currentYear,
  );
  const query = useWatchGoal(year);

  const header = (
    <View style={styles.header}>
      <DetailBackButton />
      <AppText variant="title" accessibilityRole="header">
        {t('watchGoals.screenTitle')}
      </AppText>
    </View>
  );

  if (query.isError && !query.data) {
    const message = isApiError(query.error) ? query.error.userMessage : t('watchGoals.loadError');
    return (
      <Screen scrollable>
        {header}
        <ErrorView message={message} onRetry={() => void query.refetch()} />
      </Screen>
    );
  }

  const loaded = query.data?.year === year ? query.data : undefined;

  return (
    <Screen scrollable keyboardAware>
      {header}

      <SegmentedPillTabs
        options={years.map((value) => ({ value: String(value), label: String(value), testID: `goal-year-${value}` }))}
        value={String(year)}
        onChange={(value) => setYear(Number(value))}
      />

      {loaded ? (
        // Keyed by year: switching years starts a fresh form from that year's saved goal.
        <WatchGoalForm key={year} year={year} saved={loaded.goal} />
      ) : (
        <ActivityIndicator color={colors.accent} style={styles.loading} />
      )}
    </Screen>
  );
}

/** Starts from the saved goal once; later refetches never overwrite what the user is typing. */
function WatchGoalForm({ year, saved }: { year: number; saved: WatchGoalTargets | null }) {
  const { t } = useTranslation();
  const router = useRouter();
  const save = useSaveWatchGoal(year);
  const remove = useDeleteWatchGoal(year);

  const [movieText, setMovieText] = useState(String(saved?.movieTarget ?? DEFAULT_MOVIE_TARGET));
  const [showsOn, setShowsOn] = useState(saved?.showTarget != null);
  const [showText, setShowText] = useState(String(saved?.showTarget ?? DEFAULT_SHOW_TARGET));

  const movieTarget = clampTarget(Number.parseInt(movieText, 10), MOVIE_TARGET_MIN, MOVIE_TARGET_MAX);
  const showTarget = clampTarget(Number.parseInt(showText, 10), SHOW_TARGET_MIN, SHOW_TARGET_MAX);
  const busy = save.isPending || remove.isPending;
  const mutationError = save.error ?? remove.error;

  const handleSave = () => {
    setMovieText(String(movieTarget));
    setShowText(String(showTarget));
    save.mutate(
      { movieTarget, showTarget: showsOn ? showTarget : null },
      { onSuccess: () => router.back() },
    );
  };

  return (
    <>
      {saved ? <WatchGoalCard year={year} readOnly /> : null}
      <View style={styles.section}>
        <AppText variant="subtitle">{t('watchGoals.filmTarget')}</AppText>
        <Stepper
          value={movieText}
          onChangeText={setMovieText}
          onStep={(delta) => setMovieText(String(clampTarget(movieTarget + delta, MOVIE_TARGET_MIN, MOVIE_TARGET_MAX)))}
          testID="goal-movie-target"
        />
        <AppText variant="caption" muted>
          {t('watchGoals.quickPicks')}
        </AppText>
        <View style={styles.presets}>
          {MOVIE_PRESETS.map((preset) => (
            <PresetChip
              key={preset}
              value={preset}
              selected={movieTarget === preset}
              onPress={() => setMovieText(String(preset))}
            />
          ))}
        </View>
      </View>

      <View style={styles.section}>
        <View style={styles.switchRow}>
          <AppText style={styles.switchLabel}>{t('watchGoals.showToggle')}</AppText>
          <AppSwitch value={showsOn} onValueChange={setShowsOn} testID="goal-shows-toggle" />
        </View>
        {showsOn ? (
          <>
            <AppText variant="subtitle">{t('watchGoals.showTarget')}</AppText>
            <Stepper
              value={showText}
              onChangeText={setShowText}
              onStep={(delta) => setShowText(String(clampTarget(showTarget + delta, SHOW_TARGET_MIN, SHOW_TARGET_MAX)))}
              testID="goal-show-target"
            />
            <View style={styles.presets}>
              {SHOW_PRESETS.map((preset) => (
                <PresetChip
                  key={preset}
                  value={preset}
                  selected={showTarget === preset}
                  onPress={() => setShowText(String(preset))}
                />
              ))}
            </View>
          </>
        ) : null}
      </View>

      <AppText variant="caption" muted style={styles.note}>
        {t('watchGoals.rulesNote')}
      </AppText>

      {mutationError ? (
        <AppText variant="bodySmall" style={styles.error} accessibilityRole="alert">
          {isApiError(mutationError) ? mutationError.userMessage : t('watchGoals.saveError')}
        </AppText>
      ) : null}

      <View style={styles.actions}>
        <AppButton title={t('watchGoals.save')} onPress={handleSave} loading={save.isPending} disabled={busy} testID="goal-save" />
      {saved ? (
        <AppButton
          title={t('watchGoals.remove')}
          variant="ghostDestructive"
          onPress={() => remove.mutate()}
          loading={remove.isPending}
          disabled={busy}
          testID="goal-remove"
        />
      ) : null}
      </View>
    </>
  );
}

function Stepper({
  value,
  onChangeText,
  onStep,
  testID,
}: {
  value: string;
  onChangeText: (text: string) => void;
  onStep: (delta: number) => void;
  testID: string;
}) {
  const { t } = useTranslation();
  return (
    <View style={styles.stepper}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('watchGoals.decrease')}
        onPress={() => onStep(-1)}
        hitSlop={8}
        style={styles.stepButton}
        testID={`${testID}-minus`}
      >
        <Ionicons name="remove" size={20} color={colors.accentStrong} />
      </Pressable>
      <TextInput
        value={value}
        onChangeText={(text) => onChangeText(text.replace(/[^0-9]/g, '').slice(0, 4))}
        keyboardType="number-pad"
        maxLength={4}
        style={styles.stepInput}
        selectionColor={colors.accent}
        testID={`${testID}-input`}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('watchGoals.increase')}
        onPress={() => onStep(1)}
        hitSlop={8}
        style={styles.stepButton}
        testID={`${testID}-plus`}
      >
        <Ionicons name="add" size={20} color={colors.accentStrong} />
      </Pressable>
    </View>
  );
}

function PresetChip({ value, selected, onPress }: { value: number; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.chip, selected && styles.chipSelected]}
      testID={`goal-preset-${value}`}
    >
      <AppText variant="bodySmall" style={selected ? styles.chipTextSelected : undefined}>
        {value}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  loading: {
    marginTop: spacing.xl,
  },
  section: {
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  stepButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: glass.accentBorder,
    backgroundColor: glass.accentFill,
  },
  stepInput: {
    minWidth: 96,
    height: 48,
    paddingHorizontal: spacing.md,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.inputBackground,
    color: colors.textPrimary,
    fontSize: 22,
    fontWeight: '700',
    textAlign: 'center',
  },
  presets: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipSelected: {
    borderColor: colors.accent,
    backgroundColor: glass.accentFill,
  },
  chipTextSelected: {
    color: colors.accentStrong,
    fontWeight: '700',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  switchLabel: {
    flex: 1,
  },
  note: {
    marginTop: spacing.lg,
  },
  actions: {
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
  error: {
    color: colors.error,
    marginTop: spacing.md,
  },
});
