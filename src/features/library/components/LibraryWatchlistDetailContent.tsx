import { useCallback, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  View,
} from 'react-native';
import { useLayoutWindow } from '@/features/navigation/desktop-layout';
import { useRouter } from 'expo-router';
import { useAuth } from '@/auth/useAuth';
import { ErrorView } from '@/components/common/ErrorView';
import { useWatchlistShareActions } from '@/features/watchlist-share/hooks/useWatchlistShareActions';
import { buildCatalogDetailRoute } from '@/features/details/shared/routes';
import { RenameWatchlistModal } from '@/features/watchlists/components/RenameWatchlistModal';
import { WatchlistListOptionsSheet } from '@/features/watchlists/components/WatchlistListOptionsSheet';
import { useDeleteWatchlistMutation, useRemoveWatchlistItemMutation } from '@/features/watchlists/hooks/useWatchlistMutations';
import { useStableFetchedItems } from '../hooks/useStableFetchedItems';
import { useWatchlistItems } from '@/features/watchlists/hooks/useWatchlistItems';
import { useWatchlists } from '@/features/watchlists/hooks/useWatchlists';
import { useRemoveWatchlistMember } from '@/features/watchlists/hooks/useSharedWatchlist';
import { WatchlistItemAdderBadge } from '@/features/watchlists/components/WatchlistItemAdderBadge';
import type { WatchlistItemAdder } from '@/features/watchlists/types';
import { returnFromLibraryStackScreen } from '../navigation/library-stack-navigation';
import { flattenWatchlistPages } from '@/features/watchlists/utils/library-items';
import { shouldRequestNextInfinitePage } from '@/utils/should-request-next-infinite-page';
import type { CatalogMediaFilter, LibrarySortOption } from '../types';
import type { LibraryItem as GridLibraryItem } from '../types/library';
import { getLibraryGridItemKey } from '../utils/library-item-key';
import { mapWatchlistItemToLibraryGridItem } from '../utils/map-watchlist-item-to-grid-item';
import { getAvailableSortOptions } from '../utils/library-sort';
import { LibraryEmptyState } from './LibraryEmptyState';
import { LibraryGridCard } from './LibraryGridCard';
import { LibraryLoadingState } from './LibraryLoadingState';
import { LibraryWatchlistDetailHeader } from './LibraryWatchlistDetailHeader';
import { LibraryWatchlistListControls } from './LibraryWatchlistListControls';
import { colors } from '@/theme/colors';
import { layout } from '@/theme/layout';
import { spacing } from '@/theme/spacing';
import { ScrollToTopFab } from '@/features/navigation/ScrollToTopFab';
import { useFlatListScrollToTopControl } from '@/features/navigation/useFlatListScrollToTopControl';
import { useGridColumns } from '@/features/navigation/desktop-grid';

const WATCHLIST_SORT_OPTIONS = getAvailableSortOptions(true);
const DEFAULT_WATCHLIST_SORT: LibrarySortOption = 'recentlyAdded';
const GRID_COLUMNS = 3;
const GRID_GAP = spacing.sm;

interface LibraryWatchlistDetailContentProps {
  watchlistId: string;
}

export function LibraryWatchlistDetailContent({
  watchlistId,
}: LibraryWatchlistDetailContentProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const { isAuthenticated, user } = useAuth();
  const watchlistShare = useWatchlistShareActions(watchlistId, isAuthenticated);
  const { width } = useLayoutWindow();
  const gridColumns = useGridColumns(GRID_COLUMNS);
  const [typeFilter, setTypeFilter] = useState<CatalogMediaFilter>('all');
  const [sort, setSort] = useState<LibrarySortOption>(DEFAULT_WATCHLIST_SORT);
  const watchlistsQuery = useWatchlists();
  const itemsQuery = useWatchlistItems(watchlistId, { mediaType: typeFilter, sort });
  const deleteWatchlist = useDeleteWatchlistMutation();
  const removeItem = useRemoveWatchlistItemMutation(watchlistId);
  const removeMember = useRemoveWatchlistMember(watchlistId);
  const [removingItemKey, setRemovingItemKey] = useState<string | null>(null);
  const [renameModalVisible, setRenameModalVisible] = useState(false);
  const [optionsSheetVisible, setOptionsSheetVisible] = useState(false);
  const listRef = useRef<FlatList>(null);
  const { fabVisible, onListScroll, scrollToTop, scrollEventThrottle } =
    useFlatListScrollToTopControl(listRef);

  const watchlist = useMemo(
    () => watchlistsQuery.data?.find((entry) => entry.id === watchlistId) ?? null,
    [watchlistId, watchlistsQuery.data],
  );

  // Lists from older servers have no role: they are always the user's own.
  const isOwner = watchlist?.role !== 'member';
  const memberCount = watchlist?.memberCount ?? 0;
  const isShared = !isOwner || memberCount > 0;
  const sharedSubtitle = useMemo(() => {
    if (!watchlist || !isShared) {
      return undefined;
    }

    const people = t('sharedWatchlists.peopleCount', { count: memberCount + 1 });
    return !isOwner && watchlist.owner
      ? `${t('sharedWatchlists.sharedBy', { name: watchlist.owner.displayName })} · ${people}`
      : people;
  }, [isOwner, isShared, memberCount, t, watchlist]);

  const items = useMemo(
    () => flattenWatchlistPages(itemsQuery.data?.pages ?? []),
    [itemsQuery.data?.pages],
  );
  const stableItems = useStableFetchedItems(items, itemsQuery.isFetching, watchlistId);
  const addersByKey = useMemo(() => {
    const map = new Map<string, WatchlistItemAdder>();
    for (const item of stableItems) {
      if (item.addedBy) {
        map.set(`${item.type}-${item.id}`, item.addedBy);
      }
    }
    return map;
  }, [stableItems]);

  const gridItems = useMemo(
    () => stableItems.map(mapWatchlistItemToLibraryGridItem),
    [stableItems],
  );

  const itemWidth = useMemo(
    () => (width - spacing.lg * 2 - GRID_GAP * (gridColumns - 1)) / gridColumns,
    [gridColumns, width],
  );
  const itemHeight = itemWidth / layout.posterAspectRatio;

  const handleDeleteWatchlist = useCallback(() => {
    if (!watchlist) {
      return;
    }

    deleteWatchlist.mutate(watchlist.id, {
      onSuccess: () => {
        setOptionsSheetVisible(false);
        router.back();
      },
    });
  }, [deleteWatchlist, router, watchlist]);

  const handleOverflowPress = useCallback(() => {
    if (!watchlist) {
      return;
    }

    setOptionsSheetVisible(true);
  }, [watchlist]);

  const handlePeople = useCallback(() => {
    setOptionsSheetVisible(false);
    router.push(`/watchlist/members/${watchlistId}`);
  }, [router, watchlistId]);

  const handleLeave = useCallback(() => {
    const viewerId = user?.id;
    if (!watchlist || !viewerId) {
      return;
    }

    // Confirmed inside the options sheet.
    removeMember.mutate(viewerId, {
      onSuccess: () => {
        setOptionsSheetVisible(false);
        returnFromLibraryStackScreen(router);
      },
    });
  }, [removeMember, router, user?.id, watchlist]);

  const handleShareFromMenu = useCallback(() => {
    setOptionsSheetVisible(false);
    watchlistShare.presentFromListOptions();
  }, [watchlistShare]);

  const handleItemPress = useCallback(
    (item: GridLibraryItem) => {
      router.push(buildCatalogDetailRoute(item.id, item.type));
    },
    [router],
  );

  const handleRemoveItem = useCallback(
    (item: GridLibraryItem) => {
      if (removeItem.isPending) {
        return;
      }

      const itemKey = getLibraryGridItemKey(item);
      setRemovingItemKey(itemKey);
      removeItem.mutate(
        { contentType: item.type, contentId: item.id },
        {
          onSettled: () => {
            setRemovingItemKey(null);
          },
        },
      );
    },
    [removeItem],
  );

  const handleLoadMore = useCallback(() => {
    if (!shouldRequestNextInfinitePage(itemsQuery)) {
      return;
    }

    void itemsQuery.fetchNextPage();
  }, [itemsQuery]);

  const renderItem = useCallback(
    ({ item }: { item: GridLibraryItem }) => {
      const card = (
        <LibraryGridCard
          item={item}
          category="watchlist"
          width={itemWidth}
          height={itemHeight}
          isRemoving={removingItemKey === getLibraryGridItemKey(item)}
          removeAccessibilityLabel={t('library.watchlistDetail.removeFromThisList')}
          onPress={handleItemPress}
          onRemove={handleRemoveItem}
        />
      );
      const adder = isShared ? addersByKey.get(`${item.type}-${item.id}`) : undefined;
      if (!adder) {
        return card;
      }

      return (
        <View style={{ width: itemWidth }}>
          {card}
          <View style={[styles.adderLayer, { height: itemHeight }]} pointerEvents="none">
            <WatchlistItemAdderBadge adder={adder} />
          </View>
        </View>
      );
    },
    [addersByKey, handleItemPress, handleRemoveItem, isShared, itemHeight, itemWidth, removingItemKey, t],
  );

  const listControls = (
    <LibraryWatchlistListControls
      typeFilter={typeFilter}
      onTypeFilterChange={setTypeFilter}
      sort={sort}
      sortOptions={WATCHLIST_SORT_OPTIONS}
      onSortChange={setSort}
    />
  );

  const listHeader = (
    <LibraryWatchlistDetailHeader
      title={watchlist?.name ?? t('library.watchlistDetail.defaultTitle')}
      subtitle={sharedSubtitle}
      description={watchlist?.description}
      onOverflowPress={watchlist ? handleOverflowPress : undefined}
    >
      {listControls}
    </LibraryWatchlistDetailHeader>
  );

  const watchlistModals = (
    <>
      <WatchlistListOptionsSheet
        visible={optionsSheetVisible}
        listName={watchlist?.name ?? ''}
        deleteLoading={deleteWatchlist.isPending}
        onClose={() => setOptionsSheetVisible(false)}
        onShare={isAuthenticated ? handleShareFromMenu : undefined}
        onRename={() => setRenameModalVisible(true)}
        onConfirmDelete={handleDeleteWatchlist}
        isOwner={isOwner}
        onPeople={isAuthenticated ? handlePeople : undefined}
        onLeave={isOwner ? undefined : handleLeave}
        leaveLoading={removeMember.isPending}
      />
      <RenameWatchlistModal
        visible={renameModalVisible}
        watchlistId={watchlist?.id ?? null}
        initialName={watchlist?.name ?? ''}
        initialDescription={watchlist?.description ?? ''}
        onClose={() => setRenameModalVisible(false)}
      />
    </>
  );

  if (itemsQuery.isLoading && stableItems.length === 0) {
    return (
      <View style={styles.screen}>
        {listHeader}
        <LibraryLoadingState accessibilityLabel={t('common.loadingWatchlistItems')} />
        {watchlistModals}
      </View>
    );
  }

  if (itemsQuery.isError && stableItems.length === 0) {
    return (
      <View style={styles.screen}>
        {listHeader}
        <View style={styles.centered}>
          <ErrorView
            message={t('library.watchlistDetail.loadError')}
            onRetry={() => void itemsQuery.refetch()}
          />
        </View>
        {watchlistModals}
      </View>
    );
  }

  const filteredEmptyTitle =
    typeFilter === 'movie'
      ? t('library.watchlistDetail.filteredEmpty.movies')
      : typeFilter === 'tv'
        ? t('library.watchlistDetail.filteredEmpty.tvShows')
        : t('library.watchlistDetail.filteredEmpty.all');

  const emptyComponent =
    stableItems.length === 0 ? (
      <LibraryEmptyState
        icon="bookmark"
        title={t('library.watchlistDetail.emptyTitle')}
        message={t('library.watchlistDetail.emptyMessage')}
        actionLabel={t('library.hub.browseDiscoverAction')}
        onAction={() => router.push('/(tabs)/discover')}
      />
    ) : (
      <LibraryEmptyState
        icon="bookmark"
        title={filteredEmptyTitle}
        message={t('library.watchlistDetail.filteredEmpty.message')}
      />
    );

  return (
    <>
      <View style={styles.listHost}>
      <FlatList
      ref={listRef}
      testID="library-watchlist-detail"
      data={gridItems}
      keyExtractor={getLibraryGridItemKey}
      key={`grid-${gridColumns}`}
      numColumns={gridColumns}
      columnWrapperStyle={styles.row}
      renderItem={renderItem}
      ListHeaderComponent={listHeader}
      ListEmptyComponent={emptyComponent}
      removeClippedSubviews
      ListFooterComponent={
        itemsQuery.isFetchingNextPage ? (
          <View style={styles.footerLoading}>
            <ActivityIndicator color={colors.accent} />
          </View>
        ) : null
      }
      contentContainerStyle={styles.listContent}
      onEndReached={handleLoadMore}
      onEndReachedThreshold={0.4}
      onScroll={onListScroll}
      scrollEventThrottle={scrollEventThrottle}
      initialNumToRender={layout.verticalList.initialNumToRender * gridColumns}
      maxToRenderPerBatch={layout.verticalList.maxToRenderPerBatch * gridColumns}
      windowSize={layout.verticalList.windowSize}
      />
      <ScrollToTopFab visible={fabVisible} onPress={scrollToTop} />
      </View>
      {watchlistModals}
    </>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    paddingHorizontal: spacing.lg,
  },
  listHost: {
    flex: 1,
  },
  listContent: {
    flexGrow: 1,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxl,
    gap: GRID_GAP,
  },
  row: {
    gap: GRID_GAP,
  },
  adderLayer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: layout.screenPaddingHorizontal,
  },
  footerLoading: {
    paddingVertical: spacing.lg,
    alignItems: 'center',
  },
});
