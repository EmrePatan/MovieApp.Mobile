import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { AppText } from '@/components/common/AppText';
import { getUiFormatLocaleTag } from '@/i18n';
import { colors } from '@/theme/colors';
import { glass } from '@/theme/glass';
import { borderRadius, spacing } from '@/theme/spacing';
import { formatAwardDateTime, topPercent } from '../award-league-logic';
import type { AwardEventSummary } from '../types';

interface AwardEventCardProps {
  event: AwardEventSummary;
  onPress: (slug: string) => void;
}

export const AwardEventCard = memo(function AwardEventCard({ event, onPress }: AwardEventCardProps) {
  const { t } = useTranslation();
  const locale = getUiFormatLocaleTag();

  const detail =
    event.status === 'open'
      ? t('awardLeague.locksAt', { date: formatAwardDateTime(event.predictionsLockAtUtc, locale) })
      : event.status === 'locked'
        ? t('awardLeague.lockedLine')
        : event.myResult
          ? t('awardLeague.resultLine', {
              correct: event.myResult.correctCount,
              total: event.categoryCount,
              top: topPercent(event.myResult),
            })
          : t('awardLeague.resultsOut');

  const progress =
    event.status === 'open'
      ? t('awardLeague.picked', { picked: event.myPickCount, total: event.categoryCount })
      : null;

  return (
    <Pressable
      onPress={() => onPress(event.slug)}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityLabel={[event.name, t(`awardLeague.status.${event.status}`), detail, progress].filter(Boolean).join(', ')}
      testID={`award-event-${event.slug}`}
    >
      <View style={styles.icon}>
        <Ionicons name="trophy-outline" size={22} color={colors.accent} />
      </View>
      <View style={styles.text}>
        <AppText variant="subtitle" numberOfLines={2}>
          {event.name}
        </AppText>
        <AppText variant="bodySmall" muted numberOfLines={2}>
          {detail}
        </AppText>
        {progress ? (
          <View style={styles.progressRow}>
            <View style={styles.track}>
              <View
                style={[
                  styles.fill,
                  { width: `${event.categoryCount > 0 ? (event.myPickCount / event.categoryCount) * 100 : 0}%` },
                ]}
              />
            </View>
            <AppText variant="caption" muted>
              {progress}
            </AppText>
          </View>
        ) : null}
      </View>
      <View style={[styles.chip, event.status === 'open' && styles.chipOpen]}>
        <AppText variant="caption" style={event.status === 'open' ? styles.chipOpenText : styles.chipText}>
          {t(`awardLeague.status.${event.status}`)}
        </AppText>
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md - 4,
    padding: spacing.md,
    borderRadius: borderRadius.lg,
    backgroundColor: glass.panel,
  },
  pressed: {
    opacity: 0.8,
  },
  icon: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accentTint12,
  },
  text: {
    flex: 1,
    gap: 2,
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  track: {
    flex: 1,
    height: 4,
    borderRadius: borderRadius.full,
    backgroundColor: colors.progressTrack,
    overflow: 'hidden',
  },
  fill: {
    height: 4,
    backgroundColor: colors.accent,
  },
  chip: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: borderRadius.full,
    backgroundColor: glass.panelElevated,
  },
  chipOpen: {
    backgroundColor: colors.accentTint18,
  },
  chipText: {
    color: colors.textSecondary,
  },
  chipOpenText: {
    color: colors.accent,
  },
});
