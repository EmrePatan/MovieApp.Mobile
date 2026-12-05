import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { AppText } from '@/components/common/AppText';
import { authTypography } from '@/features/auth/auth-typography';
import { colors } from '@/theme/colors';
import { glass } from '@/theme/glass';
import { borderRadius, spacing } from '@/theme/spacing';
import { ACTIVE_DAYS_PER_STREAK_WEEK, type InsightsV3Streaks } from '../types';
import { InsightsCard } from './InsightsCard';
import { InsightsSectionHeader } from './InsightsSectionHeader';

interface InsightsStreaksSectionProps {
  streaks: InsightsV3Streaks;
}

interface StreakRowProps {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  current: number;
  best: number;
  emptyHint: string;
  /** What the numbers count. Days by default. */
  unit?: 'days' | 'weeks';
  /** Extra line under the numbers, e.g. how many puzzles were solved in total. */
  footnote?: string | null;
  testID: string;
}

function StreakRow({
  icon,
  label,
  current,
  best,
  emptyHint,
  unit = 'days',
  footnote,
  testID,
}: StreakRowProps) {
  const { t } = useTranslation();
  const alive = current > 0;

  return (
    <View style={styles.row} testID={testID}>
      <View style={[styles.iconWrap, alive && styles.iconWrapAlive]}>
        <Ionicons name={icon} size={18} color={alive ? colors.accentStrong : colors.textMuted} />
      </View>
      <View style={styles.rowCopy}>
        <AppText variant="bodySmall" style={styles.label}>
          {label}
        </AppText>
        {current === 0 && best === 0 ? (
          <AppText variant="caption" muted>
            {emptyHint}
          </AppText>
        ) : (
          <AppText variant="caption" muted>
            {t('insights.streaks.best')} · {t(`insights.streaks.${unit}`, { count: best })}
          </AppText>
        )}
        {footnote ? (
          <AppText variant="caption" muted>
            {footnote}
          </AppText>
        ) : null}
      </View>
      <View style={styles.valueWrap}>
        <AppText style={[styles.value, !alive && styles.valueIdle]}>{current}</AppText>
        <AppText variant="caption" muted>
          {t('insights.streaks.current')}
        </AppText>
      </View>
    </View>
  );
}

/**
 * Watching, daily-puzzle, activity and weekly streaks: what is alive now, and the best run.
 * The activity rows are hidden when the server predates them.
 */
export function InsightsStreaksSection({ streaks }: InsightsStreaksSectionProps) {
  const { t } = useTranslation();
  const hasActivity = streaks.currentActivityStreakDays != null;

  return (
    <View style={styles.section}>
      <InsightsSectionHeader
        title={t('insights.streaks.title')}
        subtitle={t('insights.streaks.subtitle')}
        index={6}
      />
      <InsightsCard style={styles.body}>
        <StreakRow
          testID="insights-streak-watching"
          icon="flame-outline"
          label={t('insights.streaks.watching')}
          current={streaks.currentWatchStreakDays}
          best={streaks.longestWatchStreakDays}
          emptyHint={t('insights.streaks.watchEmpty')}
        />
        <View style={styles.divider} />
        <StreakRow
          testID="insights-streak-puzzle"
          icon="extension-puzzle-outline"
          label={t('insights.streaks.puzzle')}
          current={streaks.currentDailyStreakDays}
          best={streaks.longestDailyStreakDays}
          emptyHint={t('insights.streaks.puzzleEmpty')}
          footnote={
            streaks.dailyPuzzlesSolved > 0
              ? t('insights.streaks.solved', { count: streaks.dailyPuzzlesSolved })
              : null
          }
        />
        {hasActivity ? (
          <>
            <View style={styles.divider} />
            <StreakRow
              testID="insights-streak-activity"
              icon="pulse-outline"
              label={t('insights.streaks.activity')}
              current={streaks.currentActivityStreakDays ?? 0}
              best={streaks.longestActivityStreakDays ?? 0}
              emptyHint={t('insights.streaks.activityEmpty')}
            />
            <View style={styles.divider} />
            <StreakRow
              testID="insights-streak-weekly"
              icon="calendar-outline"
              label={t('insights.streaks.weekly')}
              unit="weeks"
              current={streaks.currentActivityWeeks ?? 0}
              best={streaks.longestActivityWeeks ?? 0}
              emptyHint={t('insights.streaks.weeklyEmpty')}
              footnote={t('insights.streaks.thisWeek', {
                count: streaks.activeDaysThisWeek ?? 0,
                goal: ACTIVE_DAYS_PER_STREAK_WEEK,
              })}
            />
          </>
        ) : null}
      </InsightsCard>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: spacing.xs,
  },
  body: {
    padding: spacing.md,
    gap: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: glass.panelElevated,
  },
  iconWrapAlive: {
    backgroundColor: 'rgba(236, 210, 150, 0.16)',
  },
  rowCopy: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  label: {
    color: colors.textPrimary,
    fontWeight: '600',
  },
  valueWrap: {
    alignItems: 'center',
    minWidth: 56,
  },
  value: {
    fontFamily: authTypography.wordmarkSemibold,
    fontSize: 30,
    lineHeight: 36,
    color: colors.accentStrong,
    fontVariant: ['tabular-nums'],
  },
  valueIdle: {
    color: colors.textMuted,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: glass.panelElevated,
    borderRadius: borderRadius.sm,
  },
});
