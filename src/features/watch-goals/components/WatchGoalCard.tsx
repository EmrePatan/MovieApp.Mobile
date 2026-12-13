import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { AppText } from '@/components/common/AppText';
import { colors } from '@/theme/colors';
import { glass } from '@/theme/glass';
import { spacing } from '@/theme/spacing';
import { computeGoalPace, type GoalPace } from '../pace';
import { useWatchGoal } from '../watch-goals';

interface WatchGoalCardProps {
  year: number;
  /** Injected in tests; defaults to the device clock. */
  now?: Date;
  /** On the goal screen itself the card only shows progress. */
  readOnly?: boolean;
}

/**
 * Goal progress for one year. Without a goal it invites the user to set one,
 * but only for this year or next: past years without a goal show nothing.
 */
export function WatchGoalCard({ year, now = new Date(), readOnly = false }: WatchGoalCardProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const currentYear = now.getFullYear();
  const query = useWatchGoal(year);
  const openEditor = () => router.push({ pathname: '/profile/watch-goal', params: { year: String(year) } });

  // A goal card that fails to load must not break Insights; the goal screen shows the error.
  if (!query.data) {
    return null;
  }

  const { goal, progress } = query.data;
  if (!goal) {
    if (year < currentYear) {
      return null;
    }

    const title = t('watchGoals.setTitle', { year });
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={title}
        onPress={openEditor}
        style={({ pressed }) => [styles.card, pressed && styles.pressed]}
        testID={`watch-goal-set-${year}`}
      >
        <View style={styles.row}>
          <Ionicons name="flag-outline" size={22} color={colors.accentStrong} />
          <View style={styles.copy}>
            <AppText style={styles.title}>{title}</AppText>
            <AppText variant="caption" muted>
              {t('watchGoals.setSubtitle')}
            </AppText>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.accentStrong} />
        </View>
      </Pressable>
    );
  }

  const moviePace = computeGoalPace(goal.movieTarget, progress.moviesWatched, year, now);

  return (
    <Pressable
      accessibilityRole={readOnly ? undefined : 'button'}
      accessibilityLabel={readOnly ? undefined : t('watchGoals.edit')}
      onPress={readOnly ? undefined : openEditor}
      disabled={readOnly}
      style={({ pressed }) => [styles.card, pressed && !readOnly && styles.pressed]}
      testID={`watch-goal-card-${year}`}
    >
      <View style={styles.row}>
        <Ionicons name="flag" size={20} color={colors.accentStrong} />
        <AppText style={[styles.title, styles.copy]}>{t('watchGoals.cardTitle', { year })}</AppText>
        {readOnly ? null : <Ionicons name="create-outline" size={18} color={colors.accentStrong} />}
      </View>

      <ProgressLine
        label={t('watchGoals.progressFilms', { watched: progress.moviesWatched, target: goal.movieTarget })}
        fraction={moviePace.fraction}
        testID="watch-goal-films"
      />
      <AppText variant="bodySmall" style={styles.pace} testID="watch-goal-pace">
        {paceText(t, moviePace, progress.moviesWatched, goal.movieTarget)}
      </AppText>
      {moviePace.perWeekNeeded > 0 && moviePace.status !== 'missed' ? (
        <AppText variant="caption" muted>
          {t('watchGoals.perWeek', { value: formatPerWeek(moviePace.perWeekNeeded) })}
        </AppText>
      ) : null}

      {goal.showTarget ? (
        <ProgressLine
          label={t('watchGoals.progressShows', { watched: progress.showsCompleted, target: goal.showTarget })}
          fraction={Math.min(1, progress.showsCompleted / goal.showTarget)}
          testID="watch-goal-shows"
        />
      ) : null}

      {progress.yearOnlyMovies > 0 ? (
        <AppText variant="caption" muted>
          {t('watchGoals.yearOnlyNote', { count: progress.yearOnlyMovies })}
        </AppText>
      ) : null}
    </Pressable>
  );
}

function ProgressLine({ label, fraction, testID }: { label: string; fraction: number; testID: string }) {
  const percent = Math.round(Math.min(1, Math.max(0, fraction)) * 100);
  return (
    <View style={styles.progress} testID={testID}>
      <AppText variant="bodySmall">{label}</AppText>
      <View
        style={styles.track}
        accessibilityRole="progressbar"
        accessibilityValue={{ min: 0, max: 100, now: percent }}
      >
        <View style={[styles.fill, { width: `${percent}%` }]} />
      </View>
    </View>
  );
}

export function paceText(t: TFunction, pace: GoalPace, watched: number, target: number): string {
  switch (pace.status) {
    case 'done':
      return t('watchGoals.paceDone');
    case 'missed':
      return t('watchGoals.paceMissed', { watched, target });
    case 'notStarted':
      return t('watchGoals.paceNotStarted');
    case 'ahead':
      return t('watchGoals.paceAhead', { count: pace.difference });
    case 'behind':
      return t('watchGoals.paceBehind', { count: -pace.difference });
    case 'onTrack':
      return t('watchGoals.paceOnTrack');
  }
}

function formatPerWeek(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: glass.accentBorder,
    backgroundColor: glass.accentFill,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  copy: {
    flex: 1,
    gap: 2,
  },
  title: {
    color: colors.accentStrong,
    fontWeight: '700',
  },
  pace: {
    color: colors.textPrimary,
  },
  progress: {
    gap: spacing.xs,
  },
  track: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
    backgroundColor: colors.progressTrack,
  },
  fill: {
    height: '100%',
    borderRadius: 4,
    backgroundColor: colors.progressInProgress,
  },
  pressed: {
    opacity: 0.85,
  },
});
