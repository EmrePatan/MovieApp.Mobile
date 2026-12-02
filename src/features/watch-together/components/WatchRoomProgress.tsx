import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppText } from '@/components/common/AppText';
import { colors } from '@/theme/colors';
import { glass } from '@/theme/glass';
import { borderRadius, spacing } from '@/theme/spacing';

interface WatchRoomProgressProps {
  /** 1-based number of the film on screen. */
  current: number;
  total: number;
}

/** Which film is on screen, with one segment per film in the deck. */
export function WatchRoomProgress({ current, total }: WatchRoomProgressProps) {
  const { t } = useTranslation();
  const remaining = total - current;

  return (
    <View
      style={styles.container}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={t('watchTogether.progress', { done: current, total })}
      accessibilityValue={{ min: 0, max: total, now: current }}
    >
      <View style={styles.header}>
        <View style={styles.count}>
          <AppText variant="title" style={styles.current}>
            {current}
          </AppText>
          <AppText variant="bodySmall" muted>
            / {total}
          </AppText>
        </View>
        <AppText variant="caption" style={styles.remaining}>
          {remaining > 0
            ? t('watchTogether.remaining', { count: remaining })
            : t('watchTogether.lastFilm')}
        </AppText>
      </View>
      <View style={styles.track}>
        {Array.from({ length: total }, (_, index) => (
          <View
            key={index}
            style={[
              styles.segment,
              index < current - 1 && styles.segmentDone,
              index === current - 1 && styles.segmentCurrent,
            ]}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.lg,
    backgroundColor: glass.panel,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: glass.hairline,
  },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  count: { flexDirection: 'row', alignItems: 'baseline', gap: spacing.xs },
  current: { color: colors.accentStrong, fontVariant: ['tabular-nums'] },
  remaining: { color: colors.textSecondary },
  track: { flexDirection: 'row', gap: 3 },
  segment: {
    flex: 1,
    height: 4,
    borderRadius: borderRadius.full,
    backgroundColor: colors.progressTrack,
  },
  segmentDone: { backgroundColor: colors.accentMuted },
  segmentCurrent: { backgroundColor: colors.accentStrong },
});
