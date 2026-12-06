import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { AppText } from '@/components/common/AppText';
import { PosterImage } from '@/components/common/PosterImage';
import { getAdvancedDiscover } from '@/features/discovery/api/discovery-api';
import { createDefaultAdvancedDiscoverFilters } from '@/features/discovery/advanced-discover-types';
import { StarRatingSelector } from '@/features/ratings/components/StarRatingSelector';
import { useDeleteRating, useRateContent } from '@/features/ratings/hooks/useRatingMutations';
import {
  backendScoreToStarRating,
  starRatingToBackendScore,
} from '@/features/ratings/utils/star-rating';
import type { SearchResultItem } from '@/features/search/types';
import type { CatalogItem } from '@/models/api/catalog';
import { colors } from '@/theme/colors';
import { glass } from '@/theme/glass';
import { borderRadius, spacing } from '@/theme/spacing';

/** Ratings that turn on "Recommended for you" (measured on 2026-12-06). */
export const ONBOARDING_MIN_RATINGS = 3;
/** Ratings the step asks for; more give a fuller first row of recommendations. */
export const ONBOARDING_TARGET_RATINGS = 5;
/** Only widely seen films, so most people have watched a few of them. */
const MIN_VOTE_COUNT = 5000;
const PAGE_SIZE = 20;

const POSTER_WIDTH = 64;
const POSTER_HEIGHT = 96;

function isCatalogItem(item: SearchResultItem): item is CatalogItem {
  return item.type === 'movie';
}

function useOnboardingCandidates(page: number, enabled: boolean) {
  return useQuery({
    queryKey: ['onboarding', 'rate-candidates', page],
    enabled,
    queryFn: ({ signal }) =>
      getAdvancedDiscover(
        {
          ...createDefaultAdvancedDiscoverFilters(),
          mediaType: 'movie',
          sort: 'popularity_desc',
          minVoteCount: MIN_VOTE_COUNT,
          // This year's releases are popular but few people have seen them yet.
          yearTo: new Date().getFullYear() - 1,
          page,
          pageSize: PAGE_SIZE,
        },
        signal,
      ),
    staleTime: 60 * 60 * 1000,
  });
}

interface RateRowProps {
  item: CatalogItem;
  score: number | null;
  onScoreChange: (id: string, score: number | null) => void;
}

function RateRow({ item, score, onScoreChange }: RateRowProps) {
  const rate = useRateContent('movie', item.id);
  const remove = useDeleteRating('movie', item.id);

  return (
    <View style={styles.row} testID={`onboarding-rate-${item.id}`}>
      <PosterImage uri={item.posterUrl} width={POSTER_WIDTH} height={POSTER_HEIGHT} size="w300" />
      <View style={styles.rowBody}>
        <AppText variant="bodySmall" style={styles.title} numberOfLines={2}>
          {item.title}
        </AppText>
        {item.year ? (
          <AppText variant="caption" muted>
            {item.year}
          </AppText>
        ) : null}
        <StarRatingSelector
          value={score === null ? null : backendScoreToStarRating(score)}
          onCommit={(stars) => {
            const next = starRatingToBackendScore(stars);
            onScoreChange(item.id, next);
            rate.mutate(next, { onError: () => onScoreChange(item.id, score) });
          }}
          onClear={() => {
            onScoreChange(item.id, null);
            remove.mutate(undefined, { onError: () => onScoreChange(item.id, score) });
          }}
        />
      </View>
    </View>
  );
}

interface OnboardingRateStepProps {
  onRatedCountChange: (count: number) => void;
}

/** Popular films to rate. Ratings save as they are given, through the usual rating flow. */
export function OnboardingRateStep({ onRatedCountChange }: OnboardingRateStepProps) {
  const { t } = useTranslation();
  const [pages, setPages] = useState(1);
  const [scores, setScores] = useState<Record<string, number>>({});
  const first = useOnboardingCandidates(1, true);
  const second = useOnboardingCandidates(2, pages >= 2);
  const loaded = pages === 1 ? [first] : [first, second];
  const items = loaded
    .flatMap((query) => query.data?.items ?? [])
    .filter(isCatalogItem)
    .filter((item, index, all) => all.findIndex((other) => other.id === item.id) === index);
  const ratedCount = Object.keys(scores).length;

  useEffect(() => {
    onRatedCountChange(ratedCount);
  }, [onRatedCountChange, ratedCount]);

  const handleScoreChange = useCallback((id: string, score: number | null) => {
    setScores((previous) => {
      const next = { ...previous };
      if (score === null) {
        delete next[id];
      } else {
        next[id] = score;
      }
      return next;
    });
  }, []);

  if (first.isError) {
    return (
      <View style={styles.center}>
        <AppText variant="bodySmall" muted>
          {t('onboarding.rate.error')}
        </AppText>
        <Pressable accessibilityRole="button" onPress={() => void first.refetch()}>
          <AppText style={styles.link}>{t('common.retry')}</AppText>
        </Pressable>
      </View>
    );
  }

  if (!first.data) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.accent} />
      </View>
    );
  }

  return (
    <View style={styles.list}>
      {items.map((item) => (
        <RateRow
          key={item.id}
          item={item}
          score={scores[item.id] ?? null}
          onScoreChange={handleScoreChange}
        />
      ))}
      {pages === 1 && first.data.hasNextPage ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => setPages(2)}
          style={styles.more}
          testID="onboarding-rate-more"
        >
          <AppText style={styles.link}>{t('onboarding.rate.more')}</AppText>
        </Pressable>
      ) : null}
      {pages === 2 && second.isLoading ? <ActivityIndicator color={colors.accent} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.sm },
  row: {
    flexDirection: 'row',
    gap: spacing.md,
    padding: spacing.sm,
    borderRadius: borderRadius.md,
    backgroundColor: glass.panel,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: glass.hairline,
  },
  rowBody: { flex: 1, gap: spacing.xs, justifyContent: 'center' },
  title: { color: colors.textPrimary, fontWeight: '600' },
  center: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.xl },
  more: { alignItems: 'center', paddingVertical: spacing.md },
  link: { color: colors.accent, fontWeight: '600' },
});
