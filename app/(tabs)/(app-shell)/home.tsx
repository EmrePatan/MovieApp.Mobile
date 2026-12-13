import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, FlatList, StyleSheet, View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated from 'react-native-reanimated';
import { createIosRefreshControl } from '@/components/refresh/createIosRefreshControl';
import { useAndroidPullToRefresh } from '@/components/refresh/useAndroidPullToRefresh';
import { useFocusEffect, useRouter } from 'expo-router';
import { openCatalogDetailFromTab } from '@/features/details/shared/navigation/open-catalog-detail-from-tab';
import { useQueryClient } from '@tanstack/react-query';
import { isApiError } from '@/api/errors';
import { ErrorView } from '@/components/common/ErrorView';
import { HomeEmptyState } from '@/features/home/components/HomeEmptyState';
import { HomeListHeader } from '@/features/home/components/HomeListHeader';
import { HomeGoalPrompt } from '@/features/watch-goals/components/HomeGoalPrompt';
import { HomeLoadingState } from '@/features/home/components/HomeLoadingState';
import { HomeComingUpSection } from '@/features/home/components/HomeComingUpSection';
import { HomePersonalizedLoadingSlot } from '@/features/home/components/HomePersonalizedLoadingSlot';
import { HomeSection } from '@/features/home/components/HomeSection';
import { createNowInTheatersHref } from '@/features/discovery/utils/now-in-theaters-params';
import { openLibraryStackScreen } from '@/features/library/navigation/library-stack-navigation';
import { openComingUpScreen } from '@/features/upcoming/navigation/coming-up-navigation';
import { resolveComingUpSeeAllTab } from '@/features/home/utils/coming-up-source';
import { HomeScreenShell } from '@/features/home/components/HomeScreenShell';
import { HomeTopChrome } from '@/features/home/components/HomeTopChrome';
import { useHomeFeed } from '@/features/home/hooks/useHomeFeed';
import type {
  HomeComingUpSource,
  HomeItem,
  HomeSection as HomeSectionModel,
} from '@/features/home/types';
import { DEFAULT_HOME_SECTION_SIZE } from '@/features/home/types';
import { dismissRecommendation } from '@/features/recommendations/api/recommendations-api';
import {
  getHomeRecommendationDismissKey,
  omitDismissedRecommendations,
} from '@/features/home/utils/omit-dismissed-recommendations';
import { homeSectionKeyExtractor } from '@/features/home/utils/home-list-keys';
import { getHomeSectionRowLayout } from '@/features/home/utils/home-list-layout';
import {
  buildHomeListSections,
  isHomeRecommendedLoadingSection,
} from '@/features/home/utils/build-home-list-sections';
import { shouldShowPersonalizedLoadingSlot } from '@/features/home/utils/home-personalized-loading';
import { prefetchHomeFeedImages } from '@/features/home/utils/prefetch-home-feed-images';
import { presentHomeSections } from '@/features/home/utils/present-home-sections';
import { markHomePerfEvent } from '@/perf/home-cold-start-trace';
import { performHomeSilentReselectRefresh } from '@/features/navigation/home-tab-reselect';
import { scrollFlatListToTop } from '@/features/navigation/scroll-to-top';
import { usePrimaryTabReselectHandler } from '@/features/navigation/usePrimaryTabReselectHandler';
import { layout } from '@/theme/layout';
import { spacing } from '@/theme/spacing';
import { useTabBarOverlayInset } from '@/features/navigation/useTabBarOverlayInset';

const AnimatedFlatList = Animated.createAnimatedComponent(FlatList<HomeSectionModel>);

export default function HomeScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [isHomeFocused, setIsHomeFocused] = useState(true);
  const hasLoggedMeaningfulRender = useRef(false);
  const hasLoggedPersonalizedRender = useRef(false);
  const listRef = useRef<FlatList<HomeSectionModel>>(null);
  const [dismissedRecommendationKeys, setDismissedRecommendationKeys] = useState<
    ReadonlySet<string>
  >(() => new Set());

  useEffect(() => {
    markHomePerfEvent('home_mount');
  }, []);

  useFocusEffect(
    useCallback(() => {
      setIsHomeFocused(true);

      return () => {
        setIsHomeFocused(false);
      };
    }, []),
  );

  const {
    browse,
    personalized,
    mergedSections,
    personalization,
    isInitialBrowseLoading,
    isFetching,
    refetch,
    releaseRegion = 'TR',
  } = useHomeFeed('all', DEFAULT_HOME_SECTION_SIZE, { screenActive: isHomeFocused });

  const showPersonalizedLoadingSlot = shouldShowPersonalizedLoadingSlot(
    personalization,
    personalized,
  );

  const {
    sections: presentedSections,
    heroItems,
    showColdWelcome,
  } = useMemo(() => {
    const visibleSections = omitDismissedRecommendations(mergedSections, dismissedRecommendationKeys);
    const nonEmptySections = visibleSections.filter((section) => section.items.length > 0);
    return presentHomeSections(nonEmptySections, personalization);
  }, [dismissedRecommendationKeys, mergedSections, personalization]);

  const sections = useMemo(
    () => buildHomeListSections(presentedSections, showPersonalizedLoadingSlot),
    [presentedSections, showPersonalizedLoadingSlot],
  );

  const hasVisibleBrowseContent = heroItems.length > 0 || sections.length > 0;

  useEffect(() => {
    prefetchHomeFeedImages(heroItems, presentedSections);
  }, [heroItems, presentedSections]);

  useEffect(() => {
    if (hasLoggedMeaningfulRender.current || isInitialBrowseLoading || !hasVisibleBrowseContent) {
      return;
    }

    hasLoggedMeaningfulRender.current = true;
    markHomePerfEvent('first_meaningful_render');
  }, [hasVisibleBrowseContent, isInitialBrowseLoading]);

  useEffect(() => {
    if (hasLoggedPersonalizedRender.current || personalization === 'unknown') {
      return;
    }

    const hasPersonalizedVisible =
      showColdWelcome ||
      sections.some(
        (section) => section.type === 'RecommendedForYou' || section.type === 'ComingUp',
      );

    if (!hasPersonalizedVisible) {
      return;
    }

    hasLoggedPersonalizedRender.current = true;
    markHomePerfEvent('home_personalized_render');
  }, [personalization, sections, showColdWelcome]);

  const [isManualRefreshing, setIsManualRefreshing] = useState(false);

  const handleRefresh = useCallback(() => {
    setIsManualRefreshing(true);
    void refetch().finally(() => {
      setIsManualRefreshing(false);
    });
  }, [refetch]);

  const scrollHomeToTop = useCallback(() => {
    scrollFlatListToTop(listRef);
  }, []);

  const handleSilentReselectRefresh = useCallback(() => {
    performHomeSilentReselectRefresh(refetch, isFetching);
  }, [isFetching, refetch]);

  usePrimaryTabReselectHandler('home', {
    scrollToTop: scrollHomeToTop,
    refresh: handleSilentReselectRefresh,
  });

  const handleRetryBrowse = useCallback(() => {
    void browse.refetch();
  }, [browse]);

  const handleItemPress = useCallback(
    (item: HomeItem) => {
      openCatalogDetailFromTab(
        router,
        item.id,
        item.contentType === 'movie' ? 'movie' : 'tv',
        'home',
        { queryClient },
      );
    },
    [queryClient, router],
  );

  const handleRecommendationDismiss = useCallback(
    (item: HomeItem) => {
      const key = getHomeRecommendationDismissKey(item);
      setDismissedRecommendationKeys((previous) => new Set(previous).add(key));

      dismissRecommendation(item.contentType === 'movie' ? 'movie' : 'tv', item.id).catch(() => {
        setDismissedRecommendationKeys((previous) => {
          const next = new Set(previous);
          next.delete(key);
          return next;
        });
        Alert.alert(t('home.dismissRecommendationFailed'));
      });
    },
    [t],
  );

  const handleComingUpItemPress = useCallback(
    (item: HomeItem) => {
      openCatalogDetailFromTab(
        router,
        item.id,
        item.contentType === 'movie' ? 'movie' : 'tv',
        'home',
        { queryClient },
      );
    },
    [queryClient, router],
  );

  const handleExplorePress = useCallback(() => {
    router.push('/(tabs)/discover');
  }, [router]);

  const handleTrendingSeeAll = useCallback(() => {
    openLibraryStackScreen(router, '/discover-browse?mode=trending&type=all', '/(tabs)/home');
  }, [router]);

  const handleComingUpSeeAll = useCallback(
    (source?: HomeComingUpSource) => {
      openComingUpScreen(router, resolveComingUpSeeAllTab(source), '/(tabs)/home');
    },
    [router],
  );

  const handleOnTvSeeAll = useCallback(() => {
    openLibraryStackScreen(router, '/on-tv-this-week', '/(tabs)/home');
  }, [router]);

  const handleNowInTheatersSeeAll = useCallback(() => {
    openLibraryStackScreen(
      router,
      createNowInTheatersHref({}, releaseRegion),
      '/(tabs)/home',
    );
  }, [releaseRegion, router]);

  const handleLeavingSoonSeeAll = useCallback(() => {
    openLibraryStackScreen(router, '/leaving-soon', '/(tabs)/home');
  }, [router]);

  const renderSection = useCallback(
    ({ item }: { item: HomeSectionModel }) => {
      if (isHomeRecommendedLoadingSection(item)) {
        return <HomePersonalizedLoadingSlot />;
      }

      if (item.type === 'ComingUp') {
        return (
          <HomeComingUpSection
            section={item}
            onItemPress={handleComingUpItemPress}
            onSeeAllPress={() => handleComingUpSeeAll(item.comingUpSource)}
          />
        );
      }

      const onSeeAllPress =
        item.type === 'Trending'
          ? handleTrendingSeeAll
          : item.type === 'OnTvThisWeek'
            ? handleOnTvSeeAll
            : item.type === 'NowInTheaters'
              ? handleNowInTheatersSeeAll
              : item.type === 'LeavingSoon'
                ? handleLeavingSoonSeeAll
                : undefined;

      return (
        <HomeSection
          section={item}
          onItemPress={handleItemPress}
          onSeeAllPress={onSeeAllPress}
          onItemDismiss={item.type === 'RecommendedForYou' ? handleRecommendationDismiss : undefined}
        />
      );
    },
    [
      handleComingUpItemPress,
      handleComingUpSeeAll,
      handleItemPress,
      handleLeavingSoonSeeAll,
      handleRecommendationDismiss,
      handleNowInTheatersSeeAll,
      handleOnTvSeeAll,
      handleTrendingSeeAll,
    ],
  );

  const listHeader = useMemo(
    () => (
      <HomeListHeader
        heroItems={heroItems}
        showColdWelcome={showColdWelcome}
        onItemPress={handleItemPress}
        onExplorePress={handleExplorePress}
        isScreenFocused={isHomeFocused}
      />
    ),
    [heroItems, showColdWelcome, handleItemPress, handleExplorePress, isHomeFocused],
  );

  const topChrome = useMemo(() => <HomeTopChrome />, []);

  const tabBarInset = useTabBarOverlayInset();
  const listContentStyle = useMemo(
    () => [
      sections.length === 0 && !showColdWelcome ? styles.emptyContent : styles.content,
      { paddingBottom: spacing.xl + tabBarInset },
    ],
    [sections.length, showColdWelcome, tabBarInset],
  );

  const isRefreshing = isManualRefreshing;

  const refreshControl = useMemo(
    () =>
      createIosRefreshControl({
        refreshing: isRefreshing,
        onRefresh: handleRefresh,
      }),
    [handleRefresh, isRefreshing],
  );

  const androidPullToRefresh = useAndroidPullToRefresh({
    refreshing: isRefreshing,
    onRefresh: handleRefresh,
  });

  const mergedListHeader = useMemo(
    () => (
      <>
        {androidPullToRefresh.RefreshHeader}
        {listHeader}
        <HomeGoalPrompt />
      </>
    ),
    [androidPullToRefresh.RefreshHeader, listHeader],
  );

  if (isInitialBrowseLoading) {
    return (
      <HomeScreenShell>
        {topChrome}
        <HomeLoadingState showTopChrome={false} />
      </HomeScreenShell>
    );
  }

  if (browse.isError && !browse.data) {
    const error = browse.error;

    if (isApiError(error) && error.kind === 'unauthorized') {
      return (
        <HomeScreenShell>
          {topChrome}
          <View style={styles.centered}>
            <HomeLoadingState showTopChrome={false} />
          </View>
        </HomeScreenShell>
      );
    }

    const message = isApiError(error) ? error.userMessage : t('common.unableToLoadSection');

    return (
      <HomeScreenShell>
        {topChrome}
        <View style={styles.centered}>
          <ErrorView
            message={message}
            onRetry={handleRetryBrowse}
            retryLabel={t('common.tryAgain')}
          />
        </View>
      </HomeScreenShell>
    );
  }

  const homeList = (
    <AnimatedFlatList
      ref={listRef}
      data={sections}
      keyExtractor={homeSectionKeyExtractor}
      renderItem={renderSection}
      ListHeaderComponent={mergedListHeader}
      ListEmptyComponent={showColdWelcome ? null : HomeEmptyState}
      contentContainerStyle={listContentStyle}
      refreshControl={refreshControl}
      onScroll={androidPullToRefresh.scrollHandler}
      scrollEventThrottle={16}
      showsVerticalScrollIndicator={false}
      initialNumToRender={layout.verticalList.initialNumToRender}
      maxToRenderPerBatch={layout.verticalList.maxToRenderPerBatch}
      windowSize={layout.verticalList.windowSize}
      getItemLayout={getHomeSectionRowLayout}
      removeClippedSubviews
    />
  );

  return (
    <HomeScreenShell>
      {topChrome}
      {androidPullToRefresh.enabled ? (
        <GestureDetector gesture={androidPullToRefresh.composedGesture}>{homeList}</GestureDetector>
      ) : (
        homeList
      )}
    </HomeScreenShell>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingBottom: spacing.xl,
  },
  emptyContent: {
    flexGrow: 1,
    paddingBottom: spacing.xl,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
});
