import { useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppText } from '@/components/common/AppText';
import { ErrorView } from '@/components/common/ErrorView';
import { SegmentedPillTabs } from '@/components/common/SegmentedPillTabs';
import { UserAvatar } from '@/components/common/UserAvatar';
import { colors } from '@/theme/colors';
import { glass } from '@/theme/glass';
import { borderRadius, spacing } from '@/theme/spacing';
import { describeAwardError, topPercent } from '../award-league-logic';
import { useAwardLeaderboard } from '../hooks/useAwardLeaderboard';
import type { AwardLeaderboardEntry, AwardLeaderboardScope } from '../types';

interface AwardLeaderboardPanelProps {
  slug: string;
  scored: boolean;
}

/** Global and following rankings. Only shown once results exist. */
export function AwardLeaderboardPanel({ slug, scored }: AwardLeaderboardPanelProps) {
  const { t } = useTranslation();
  const [scope, setScope] = useState<AwardLeaderboardScope>('global');
  const query = useAwardLeaderboard(slug, scope, scored);

  if (!scored) {
    return (
      <View style={styles.empty}>
        <AppText variant="bodySmall" muted center>
          {t('awardLeague.leaderboardLater')}
        </AppText>
      </View>
    );
  }

  const board = query.data;
  const meListed = board?.entries.some((entry) => entry.isMe) ?? false;

  return (
    <View style={styles.panel}>
      <SegmentedPillTabs
        options={[
          { value: 'global', label: t('awardLeague.scope.global'), testID: 'award-scope-global' },
          { value: 'following', label: t('awardLeague.scope.following'), testID: 'award-scope-following' },
        ]}
        value={scope}
        onChange={setScope}
      />

      {query.isLoading ? <ActivityIndicator color={colors.accent} style={styles.loading} /> : null}
      {query.error && !board ? (
        <ErrorView
          message={describeAwardError(query.error, t)}
          onRetry={() => void query.refetch()}
          retryLabel={t('common.tryAgain')}
        />
      ) : null}

      {board ? (
        <>
          <AppText variant="caption" muted>
            {t('awardLeague.players', { count: board.playerCount })}
          </AppText>
          {board.entries.length === 0 ? (
            <AppText variant="bodySmall" muted center style={styles.emptyText}>
              {scope === 'following' ? t('awardLeague.followingEmpty') : t('awardLeague.globalEmpty')}
            </AppText>
          ) : (
            board.entries.map((entry, index) => (
              <LeaderboardRow key={entry.user?.id ?? `private-${index}`} entry={entry} />
            ))
          )}
          {board.me && !meListed ? (
            <View style={[styles.row, styles.rowMe]} testID="award-leaderboard-me">
              <AppText variant="subtitle" style={styles.rank}>
                {board.me.rank}
              </AppText>
              <AppText variant="body" style={styles.name}>
                {t('awardLeague.you')}
              </AppText>
              <AppText variant="caption" muted>
                {t('awardLeague.top', { percent: topPercent(board.me) })}
              </AppText>
              <AppText variant="subtitle" style={styles.score}>
                {board.me.score}
              </AppText>
            </View>
          ) : null}
        </>
      ) : null}
    </View>
  );
}

function LeaderboardRow({ entry }: { entry: AwardLeaderboardEntry }) {
  const { t } = useTranslation();
  const name = entry.isMe
    ? t('awardLeague.you')
    : entry.user
      ? entry.user.displayName || entry.user.userName
      : t('awardLeague.privatePlayer');

  return (
    <View
      style={[styles.row, entry.isMe && styles.rowMe]}
      accessible
      accessibilityLabel={t('awardLeague.rowAccessibility', { rank: entry.rank, name, score: entry.score })}
      testID={entry.isMe ? 'award-leaderboard-row-me' : undefined}
    >
      <AppText variant="subtitle" style={styles.rank}>
        {entry.rank}
      </AppText>
      <UserAvatar
        displayName={entry.user?.displayName ?? '?'}
        effectiveAvatarUrl={entry.user?.avatarUrl}
        size={32}
      />
      <AppText variant="body" numberOfLines={1} style={styles.name} muted={!entry.user}>
        {name}
      </AppText>
      <AppText variant="subtitle" style={styles.score}>
        {entry.score}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    gap: spacing.sm,
  },
  empty: {
    padding: spacing.lg,
    borderRadius: borderRadius.lg,
    backgroundColor: glass.panel,
  },
  emptyText: {
    paddingVertical: spacing.lg,
  },
  loading: {
    marginVertical: spacing.lg,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 4,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md - 4,
    borderRadius: borderRadius.md,
    backgroundColor: glass.panel,
  },
  rowMe: {
    borderWidth: 1,
    borderColor: colors.borderAccent,
    backgroundColor: colors.accentTint12,
  },
  rank: {
    minWidth: 28,
    textAlign: 'center',
  },
  name: {
    flex: 1,
  },
  score: {
    color: colors.accent,
  },
});
