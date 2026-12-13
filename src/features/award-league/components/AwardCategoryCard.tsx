import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { AppText } from '@/components/common/AppText';
import { PosterImage } from '@/components/common/PosterImage';
import { colors } from '@/theme/colors';
import { glass } from '@/theme/glass';
import { borderRadius, spacing } from '@/theme/spacing';
import { awardCategoryLabel, pickOutcome, pickShare } from '../award-league-logic';
import type { AwardCategory, AwardNominee } from '../types';

const THUMB = { width: 40, height: 60 };

interface AwardCategoryCardProps {
  category: AwardCategory;
  /** Picks open: rows are buttons. */
  editable: boolean;
  scored: boolean;
  onPick: (categoryKey: string, nomineeId: string) => void;
}

export const AwardCategoryCard = memo(function AwardCategoryCard({
  category,
  editable,
  scored,
  onPick,
}: AwardCategoryCardProps) {
  const { t } = useTranslation();
  const label = awardCategoryLabel(t, category);
  const outcome = pickOutcome(category, scored);

  return (
    <View style={styles.card} testID={`award-category-${category.key}`}>
      <View style={styles.header}>
        <AppText variant="subtitle" style={styles.title} accessibilityRole="header">
          {label}
        </AppText>
        {category.points > 1 ? (
          <AppText variant="caption" style={styles.points}>
            {t('awardLeague.points', { count: category.points })}
          </AppText>
        ) : null}
        {outcome === 'correct' || outcome === 'incorrect' || outcome === 'noPick' ? (
          <View
            style={[styles.outcome, outcome === 'correct' ? styles.outcomeCorrect : styles.outcomeMissed]}
            accessibilityLabel={t(`awardLeague.outcome.${outcome}`)}
            testID={`award-outcome-${category.key}`}
          >
            <Ionicons
              name={outcome === 'correct' ? 'checkmark' : outcome === 'incorrect' ? 'close' : 'remove'}
              size={14}
              color={outcome === 'correct' ? colors.success : colors.textSecondary}
            />
            <AppText variant="caption" style={outcome === 'correct' ? styles.correctText : styles.missedText}>
              {t(`awardLeague.outcome.${outcome}`)}
            </AppText>
          </View>
        ) : null}
      </View>

      {category.nominees.map((nominee) => (
        <NomineeRow
          key={nominee.id}
          nominee={nominee}
          selected={nominee.id === category.myNomineeId}
          share={pickShare(nominee, category.totalPicks)}
          onSelect={editable ? () => onPick(category.key, nominee.id) : undefined}
          categoryLabel={label}
        />
      ))}
    </View>
  );
});

interface NomineeRowProps {
  nominee: AwardNominee;
  selected: boolean;
  share: number | null;
  /** Absent once picks are closed: the row is then plain text. */
  onSelect?: () => void;
  categoryLabel: string;
}

function NomineeRow({ nominee, selected, share, onSelect, categoryLabel }: NomineeRowProps) {
  const editable = onSelect !== undefined;
  const { t } = useTranslation();
  const winner = nominee.isWinner === true;
  const state = [
    selected ? t('awardLeague.myPick') : null,
    winner ? t('awardLeague.winner') : null,
    share !== null ? t('awardLeague.sharePercent', { percent: share }) : null,
  ]
    .filter(Boolean)
    .join(', ');

  const content = (
    <>
      <PosterImage
        uri={nominee.profilePath ?? nominee.posterPath}
        width={THUMB.width}
        height={THUMB.height}
        size="w92"
      />
      <View style={styles.rowText}>
        <AppText variant="body" numberOfLines={2} style={winner ? styles.winnerName : undefined}>
          {nominee.displayName}
        </AppText>
        {nominee.subtitle ? (
          <AppText variant="caption" muted numberOfLines={1}>
            {nominee.subtitle}
          </AppText>
        ) : null}
        {share !== null ? (
          <View style={styles.shareRow}>
            <View style={styles.shareTrack}>
              <View style={[styles.shareFill, { width: `${share}%` }, selected && styles.shareFillMine]} />
            </View>
            <AppText variant="caption" muted style={styles.sharePercent}>
              {`${share}%`}
            </AppText>
          </View>
        ) : null}
      </View>
      {winner ? (
        <Ionicons name="trophy" size={18} color={colors.accent} testID={`award-winner-${nominee.id}`} />
      ) : null}
      <Ionicons
        name={selected ? 'checkmark-circle' : 'ellipse-outline'}
        size={22}
        color={selected ? colors.accent : colors.textMuted}
        style={!editable && !selected ? styles.hidden : undefined}
      />
    </>
  );

  if (!editable) {
    return (
      <View
        style={[styles.row, selected && styles.rowSelected]}
        accessible
        accessibilityLabel={`${nominee.displayName}${nominee.subtitle ? `, ${nominee.subtitle}` : ''}${state ? `, ${state}` : ''}`}
        testID={`award-nominee-${nominee.id}`}
      >
        {content}
      </View>
    );
  }

  return (
    <Pressable
      onPress={onSelect}
      style={({ pressed }) => [styles.row, selected && styles.rowSelected, pressed && styles.pressed]}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={`${nominee.displayName}${nominee.subtitle ? `, ${nominee.subtitle}` : ''}`}
      accessibilityHint={t('awardLeague.pickHint', { category: categoryLabel })}
      testID={`award-nominee-${nominee.id}`}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: glass.panel,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    gap: spacing.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  title: {
    flexShrink: 1,
  },
  points: {
    color: colors.accent,
  },
  outcome: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: borderRadius.full,
    marginLeft: 'auto',
  },
  outcomeCorrect: {
    backgroundColor: colors.successTint12,
  },
  outcomeMissed: {
    backgroundColor: glass.panelElevated,
  },
  correctText: {
    color: colors.success,
  },
  missedText: {
    color: colors.textSecondary,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md - 4,
    padding: spacing.xs,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: 'transparent',
    minHeight: 68,
  },
  rowSelected: {
    borderColor: colors.borderAccent,
    backgroundColor: colors.accentTint12,
  },
  pressed: {
    opacity: 0.75,
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  winnerName: {
    color: colors.accentStrong,
  },
  shareRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: 2,
  },
  shareTrack: {
    flex: 1,
    height: 4,
    borderRadius: borderRadius.full,
    backgroundColor: colors.progressTrack,
    overflow: 'hidden',
  },
  shareFill: {
    height: 4,
    backgroundColor: colors.textMuted,
  },
  shareFillMine: {
    backgroundColor: colors.accent,
  },
  sharePercent: {
    minWidth: 34,
    textAlign: 'right',
  },
  hidden: {
    opacity: 0,
  },
});
