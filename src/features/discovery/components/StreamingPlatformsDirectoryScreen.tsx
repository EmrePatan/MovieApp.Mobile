import { useCallback, useMemo } from 'react';
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  View,
} from 'react-native';
import { useLayoutWindow } from '@/features/navigation/desktop-layout';
import { useTranslation } from 'react-i18next';
import { AppText } from '@/components/common/AppText';
import { StackListScreen } from '@/components/layout/StackListScreen';
import { DetailBackButton } from '@/features/details/shared/components/DetailScreenScaffold';
import { StreamingProviderPosterCard } from '@/features/discovery/components/StreamingProviderPosterCard';
import { useDiscoveryWatchProviders } from '@/features/discovery/hooks/useDiscoveryWatchProviders';
import {
  DEFAULT_STREAMING_HUB_MEDIA_TYPE,
  listStreamingHubProvidersWithFallback,
} from '@/features/discovery/streaming-platform-hub-types';
import type { DiscoveryWatchProvider } from '@/features/discovery/watch-provider-types';
import { useRegionalPreference } from '@/features/regions/hooks/useRegionalPreference';
import { colors } from '@/theme/colors';
import { layout } from '@/theme/layout';
import { spacing } from '@/theme/spacing';
import { useGridColumns } from '@/features/navigation/desktop-grid';

const GRID_COLUMNS = 3;
const GRID_GAP = spacing.md;

export function StreamingPlatformsDirectoryScreen() {
  const { t } = useTranslation();
  const { width: windowWidth } = useLayoutWindow();
  const gridColumns = useGridColumns(GRID_COLUMNS);
  const { region: watchRegion, isHydrated } = useRegionalPreference();
  const providersQuery = useDiscoveryWatchProviders(
    DEFAULT_STREAMING_HUB_MEDIA_TYPE,
    watchRegion,
    isHydrated,
  );

  const providers = useMemo(
    () => listStreamingHubProvidersWithFallback(providersQuery.data?.providers),
    [providersQuery.data?.providers],
  );

  const gridLayout = useMemo(() => {
    // Desktop adds columns, so the grid may use the whole content column.
    const contentWidth =
      gridColumns > GRID_COLUMNS ? windowWidth : Math.min(windowWidth, layout.maxContentWidth);
    const horizontalPadding = layout.screenPaddingHorizontal;
    const innerWidth = contentWidth - horizontalPadding * 2;
    const tileWidth = (innerWidth - GRID_GAP * (gridColumns - 1)) / gridColumns;
    const tileHeight = tileWidth / layout.posterAspectRatio;

    return {
      contentWidth,
      tileWidth,
      tileHeight,
    };
  }, [gridColumns, windowWidth]);

  const tileSize = useMemo(
    () => ({ width: gridLayout.tileWidth, height: gridLayout.tileHeight }),
    [gridLayout.tileHeight, gridLayout.tileWidth],
  );

  const listHeader = useMemo(
    () => (
      <View style={styles.header}>
        <AppText variant="title" accessibilityRole="header">
          {t('discover.streamingPlatformsHub.directoryTitle')}
        </AppText>
        <AppText variant="bodySmall" muted>
          {t('discover.streamingPlatformsHub.directorySubtitle')}
        </AppText>
      </View>
    ),
    [t],
  );

  const renderItem = useCallback(
    ({ item }: { item: DiscoveryWatchProvider }) => (
      <StreamingProviderPosterCard
        provider={item}
        watchRegion={watchRegion}
        queryEnabled={isHydrated}
        tileSize={tileSize}
      />
    ),
    [isHydrated, tileSize, watchRegion],
  );

  return (
    <StackListScreen
      testID="streaming-platforms-directory"
      topBar={
        <View style={styles.topBar}>
          <DetailBackButton />
        </View>
      }
    >
      {providersQuery.isLoading && providers.length === 0 ? (
        <View style={styles.loading}>
          <ActivityIndicator color={colors.accent} />
        </View>
      ) : (
        <FlatList
          data={providers}
          key={`grid-${gridColumns}-${gridLayout.tileWidth}`}
          numColumns={gridColumns}
          keyExtractor={(item) => String(item.providerId)}
          renderItem={renderItem}
          ListHeaderComponent={listHeader}
          columnWrapperStyle={styles.row}
          contentContainerStyle={[
            styles.listContent,
            { maxWidth: gridLayout.contentWidth, alignSelf: 'center', width: '100%' },
          ]}
          showsVerticalScrollIndicator={false}
        />
      )}
    </StackListScreen>
  );
}

const styles = StyleSheet.create({
  topBar: {
    paddingHorizontal: layout.screenPaddingHorizontal,
  },
  header: {
    gap: spacing.xs,
    paddingBottom: spacing.lg,
  },
  listContent: {
    paddingHorizontal: layout.screenPaddingHorizontal,
    paddingBottom: spacing.xxl,
    gap: GRID_GAP,
  },
  row: {
    gap: GRID_GAP,
  },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
