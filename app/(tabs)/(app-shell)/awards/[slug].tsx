import { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/auth/useAuth';
import { AppButton } from '@/components/buttons/AppButton';
import { AppText } from '@/components/common/AppText';
import { ErrorView } from '@/components/common/ErrorView';
import { SegmentedPillTabs } from '@/components/common/SegmentedPillTabs';
import { DetailBackButton } from '@/features/details/shared/components/DetailScreenScaffold';
import {
  ballotProgress,
  canPick,
  describeAwardError,
  formatAwardDateTime,
  topPercent,
} from '@/features/award-league/award-league-logic';
import { AwardCategoryCard } from '@/features/award-league/components/AwardCategoryCard';
import { AwardFeedShare } from '@/features/award-league/components/AwardFeedShare';
import { AwardLeaderboardPanel } from '@/features/award-league/components/AwardLeaderboardPanel';
import { AwardPicksShareSheet } from '@/features/award-league/components/AwardPicksShareSheet';
import { AwardResultShareSheet } from '@/features/award-league/components/AwardResultShareSheet';
import { useAwardEvent } from '@/features/award-league/hooks/useAwardEvent';
import type { AwardCategory } from '@/features/award-league/types';
import { getUiFormatLocaleTag } from '@/i18n';
import { colors } from '@/theme/colors';
import { glass } from '@/theme/glass';
import { borderRadius, spacing } from '@/theme/spacing';

type Tab = 'ballot' | 'leaderboard';

export default function AwardEventScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { slug: rawSlug } = useLocalSearchParams<{ slug?: string }>();
  const slug = typeof rawSlug === 'string' ? rawSlug : '';
  const { isAuthenticated } = useAuth();
  const game = useAwardEvent(slug, isAuthenticated);
  const { detail } = game;
  const [tab, setTab] = useState<Tab>('ballot');
  const [shareOpen, setShareOpen] = useState(false);
  const [picksShareOpen, setPicksShareOpen] = useState(false);

  const scored = detail?.status === 'scored';
  const editable = detail ? canPick(detail) : false;
  const progress = ballotProgress(detail?.categories ?? []);
  const locale = getUiFormatLocaleTag();
  const { pick, clearPickError } = game;

  const handlePick = useCallback(
    (categoryKey: string, nomineeId: string) => {
      clearPickError();
      pick(categoryKey, nomineeId);
    },
    [clearPickError, pick],
  );

  const renderCategory = useCallback(
    ({ item }: { item: AwardCategory }) => (
      <AwardCategoryCard category={item} editable={editable} scored={scored} onPick={handlePick} />
    ),
    [editable, handlePick, scored],
  );

  if (!isAuthenticated) {
    return (
      <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
        <View style={styles.header}>
          <DetailBackButton />
        </View>
        <View style={styles.center}>
          <AppText variant="bodySmall" muted center>
            {t('awardLeague.signInMessage')}
          </AppText>
          <AppButton title={t('common.signInTitleCase')} variant="secondary" onPress={() => router.push('/(auth)/login')} />
        </View>
      </SafeAreaView>
    );
  }

  const statusLine = !detail
    ? null
    : editable
      ? t('awardLeague.locksAt', { date: formatAwardDateTime(detail.predictionsLockAtUtc, locale) })
      : detail.status === 'scored'
        ? t('awardLeague.resultsOut')
        : t('awardLeague.lockedLine');

  const header = (
    <View style={styles.headerBlock}>
      <View style={styles.header}>
        <DetailBackButton />
        <AppText variant="title" accessibilityRole="header">
          {detail?.name ?? t('awardLeague.title')}
        </AppText>
        {statusLine ? (
          <AppText variant="bodySmall" muted testID="award-status-line">
            {statusLine}
          </AppText>
        ) : null}
      </View>

      {detail && editable ? (
        <View style={styles.progress} accessibilityLabel={t('awardLeague.picked', progress)}>
          <View style={styles.track}>
            <View style={[styles.fill, { width: `${progress.total ? (progress.picked / progress.total) * 100 : 0}%` }]} />
          </View>
          <AppText variant="caption" muted testID="award-progress">
            {progress.complete ? t('awardLeague.ballotComplete') : t('awardLeague.picked', progress)}
          </AppText>
        </View>
      ) : null}

      {detail && !detail.myResult && progress.picked > 0 ? (
        <Pressable
          onPress={() => setPicksShareOpen(true)}
          accessibilityRole="button"
          accessibilityLabel={t('awardLeague.share.picksTitle')}
          style={styles.picksShare}
          testID="award-open-picks-share"
        >
          <Ionicons name="share-outline" size={18} color={colors.accent} />
          <AppText variant="bodySmall" style={styles.picksShareText}>
            {t('awardLeague.share.picksTitle')}
          </AppText>
        </Pressable>
      ) : null}

      {detail ? <AwardFeedShare key={detail.slug} detail={detail} /> : null}

      {detail?.myResult ? (
        <View style={styles.result} testID="award-my-result">
          <View style={styles.resultText}>
            <AppText variant="subtitle">
              {t('awardLeague.resultLine', {
                correct: detail.myResult.correctCount,
                total: detail.categories.length,
                top: topPercent(detail.myResult),
              })}
            </AppText>
            <AppText variant="bodySmall" muted>
              {t('awardLeague.rankOf', { rank: detail.myResult.rank, count: detail.myResult.playerCount })}
              {' · '}
              {t('awardLeague.pointsTotal', { count: detail.myResult.score })}
            </AppText>
          </View>
          <Pressable
            onPress={() => setShareOpen(true)}
            accessibilityRole="button"
            accessibilityLabel={t('awardLeague.share.cta')}
            hitSlop={8}
            style={styles.shareButton}
            testID="award-open-share"
          >
            <Ionicons name="share-outline" size={20} color={colors.accent} />
          </Pressable>
        </View>
      ) : null}

      {game.pickError ? (
        <AppText variant="bodySmall" style={styles.error} accessibilityRole="alert" testID="award-pick-error">
          {describeAwardError(game.pickError, t)}
        </AppText>
      ) : null}

      {detail ? (
        <SegmentedPillTabs
          options={[
            { value: 'ballot', label: t('awardLeague.tabs.ballot'), testID: 'award-tab-ballot' },
            { value: 'leaderboard', label: t('awardLeague.tabs.leaderboard'), testID: 'award-tab-leaderboard' },
          ]}
          value={tab}
          onChange={setTab}
        />
      ) : null}
    </View>
  );

  if (!detail) {
    return (
      <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
        <View style={styles.content}>
          {header}
          {game.isLoading ? (
            <ActivityIndicator color={colors.accent} size="large" style={styles.loading} />
          ) : (
            <ErrorView
              message={describeAwardError(game.loadError, t)}
              onRetry={() => void game.reload()}
              retryLabel={t('common.tryAgain')}
            />
          )}
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      {tab === 'ballot' ? (
        <FlatList
          data={detail.categories}
          keyExtractor={(category) => category.key}
          renderItem={renderCategory}
          ListHeaderComponent={header}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          contentContainerStyle={styles.content}
          refreshing={game.isRefetching}
          onRefresh={() => void game.reload()}
          initialNumToRender={4}
          windowSize={7}
        />
      ) : (
        <FlatList
          data={[]}
          renderItem={null}
          ListHeaderComponent={
            <View style={styles.leaderboard}>
              {header}
              <AwardLeaderboardPanel slug={slug} scored={scored} />
            </View>
          }
          contentContainerStyle={styles.content}
        />
      )}

      {!detail.myResult && progress.picked > 0 ? (
        <AwardPicksShareSheet
          visible={picksShareOpen}
          onClose={() => setPicksShareOpen(false)}
          eventName={detail.name}
          categories={detail.categories}
        />
      ) : null}

      {detail.myResult ? (
        <AwardResultShareSheet
          visible={shareOpen}
          onClose={() => setShareOpen(false)}
          eventName={detail.name}
          categoryCount={detail.categories.length}
          result={detail.myResult}
        />
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  headerBlock: {
    gap: spacing.md - 4,
    marginBottom: spacing.md,
  },
  header: {
    gap: spacing.xs,
  },
  center: {
    padding: spacing.lg,
    gap: spacing.md,
    alignItems: 'center',
  },
  progress: {
    gap: spacing.xs,
  },
  track: {
    height: 6,
    borderRadius: borderRadius.full,
    backgroundColor: colors.progressTrack,
    overflow: 'hidden',
  },
  fill: {
    height: 6,
    backgroundColor: colors.accent,
  },
  result: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: borderRadius.lg,
    backgroundColor: glass.panel,
    borderWidth: 1,
    borderColor: colors.borderAccent,
  },
  picksShare: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    minHeight: 40,
    borderRadius: borderRadius.full,
    backgroundColor: colors.accentTint12,
  },
  picksShareText: {
    color: colors.accent,
    fontWeight: '600',
  },
  resultText: {
    flex: 1,
    gap: 2,
  },
  shareButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: borderRadius.full,
    backgroundColor: colors.accentTint12,
  },
  error: {
    color: colors.error,
  },
  separator: {
    height: spacing.md - 4,
  },
  loading: {
    marginTop: spacing.xl,
  },
  leaderboard: {
    gap: 0,
  },
});
