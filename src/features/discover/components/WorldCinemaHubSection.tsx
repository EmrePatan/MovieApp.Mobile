import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { AppText } from '@/components/common/AppText';
import { openCatalogDetailFromTab } from '@/features/details/shared/navigation/open-catalog-detail-from-tab';
import { useWorldCinemaPreview } from '@/features/discovery/hooks/useWorldCinemaPreview';
import {
  DEFAULT_WORLD_CINEMA_MEDIA_TYPE,
  DEFAULT_WORLD_CINEMA_ORIGIN_COUNTRY,
} from '@/features/discovery/world-cinema-types';
import {
  getWorldCinemaCollectionLabel,
  getWorldCinemaTabFlag,
  WORLD_CINEMA_CURATED_COLLECTIONS,
} from '@/features/discovery/world-cinema-collections';
import { createWorldCinemaHref } from '@/features/discovery/utils/world-cinema-params';
import type { SearchResultItem } from '@/features/search/types';
import { useQueryClient } from '@tanstack/react-query';
import { DiscoverPreviewSection } from './DiscoverPreviewSection';
import { premiumSheet } from '@/theme/premium-sheet';
import { borderRadius, spacing } from '@/theme/spacing';
import { RailList } from '@/features/navigation/RailList';

export function WorldCinemaHubSection() {
  const { t } = useTranslation();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [selectedOriginCountry, setSelectedOriginCountry] = useState(
    DEFAULT_WORLD_CINEMA_ORIGIN_COUNTRY,
  );
  const previewQuery = useWorldCinemaPreview(selectedOriginCountry, 'movie');

  const previewItems = (previewQuery.data?.items ?? []).filter(
    (item) => item.type === 'movie' || item.type === 'tv',
  );

  const handlePreviewItemPress = useCallback(
    (item: SearchResultItem) => {
      if (item.type === 'person') {
        return;
      }

      openCatalogDetailFromTab(router, item.id, item.type, 'discover', { queryClient });
    },
    [queryClient, router],
  );

  const openWorldCinema = useCallback(() => {
    router.push(
      createWorldCinemaHref({
        mediaType: DEFAULT_WORLD_CINEMA_MEDIA_TYPE,
        originCountry: selectedOriginCountry,
      }),
    );
  }, [router, selectedOriginCountry]);

  return (
    <View style={styles.section} testID="world-cinema-hub">
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Ionicons name="earth-outline" size={18} color={premiumSheet.mutedGold} />
          <AppText variant="subtitle" accessibilityRole="header">
            {t('discover.worldCinemaHub.title')}
          </AppText>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('discover.worldCinemaHub.seeAllAccessibility')}
          onPress={openWorldCinema}
          style={({ pressed }) => [styles.exploreButton, pressed && styles.pressed]}
        >
          <AppText variant="bodySmall" style={styles.exploreLabel}>
            {t('discover.worldCinemaHub.seeAll')}
          </AppText>
          <Ionicons name="chevron-forward" size={16} color={premiumSheet.mutedGold} />
        </Pressable>
      </View>

      <RailList
        horizontal
        data={WORLD_CINEMA_CURATED_COLLECTIONS}
        keyExtractor={(item) => item.originCountry}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipList}
        renderItem={({ item }) => {
          const selected = item.originCountry === selectedOriginCountry;
          const flag = getWorldCinemaTabFlag(item.originCountry);
          const label = getWorldCinemaCollectionLabel(item.originCountry);

          return (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected }}
              accessibilityLabel={label}
              onPress={() => setSelectedOriginCountry(item.originCountry)}
              style={({ pressed }) => [
                styles.chip,
                selected && styles.chipSelected,
                pressed && styles.pressed,
              ]}
              testID={`world-cinema-chip-${item.originCountry}`}
            >
              <View style={styles.chipContent}>
                {flag ? (
                  <AppText variant="bodySmall" style={styles.chipFlag}>
                    {flag}
                  </AppText>
                ) : null}
                <AppText variant="bodySmall" style={selected ? styles.chipLabelSelected : undefined}>
                  {label}
                </AppText>
              </View>
            </Pressable>
          );
        }}
      />

      <DiscoverPreviewSection
        hideTitle
        items={previewItems}
        isLoading={previewQuery.isLoading}
        isError={previewQuery.isError}
        onRetry={() => void previewQuery.refetch()}
        onItemPress={handlePreviewItemPress}
        emptyMessage={t('discover.worldCinemaHub.empty')}
        testID="world-cinema-preview"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: spacing.md,
  },
  header: {
    paddingHorizontal: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  exploreButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  exploreLabel: {
    color: premiumSheet.mutedGold,
    fontWeight: '600',
  },
  chipList: {
    paddingHorizontal: spacing.lg,
    gap: 6,
  },
  chip: {
    borderWidth: 1,
    borderColor: premiumSheet.rowBorder,
    backgroundColor: premiumSheet.secondary,
    borderRadius: borderRadius.full,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  chipContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  chipFlag: {
    fontSize: 14,
    lineHeight: 18,
  },
  chipSelected: {
    borderColor: premiumSheet.goldBorder,
    backgroundColor: premiumSheet.elevated,
  },
  chipLabelSelected: {
    color: premiumSheet.mutedGold,
    fontWeight: '600',
  },

  pressed: {
    opacity: 0.85,
  },
});
