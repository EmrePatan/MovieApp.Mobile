import { memo, useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import type { HomeItem, HomeSection as HomeSectionModel } from '../types';
import { HomeSectionHeader } from './HomeSectionHeader';
import { HomeContentCard } from './HomeContentCard';
import { homeItemKeyExtractor } from '../utils/home-list-keys';
import { getHomeRailItemLayout } from '../utils/home-list-layout';
import { getHomeSectionVariant } from '../utils/home-section-variant';
import { resolveHomeSectionHeaderIcon } from '../utils/home-section-header-icon';
import { resolveHomeSectionTitle } from '../utils/resolve-home-section-title';
import { layout } from '@/theme/layout';
import { resolveHomeSectionPosterSize } from '../utils/home-hero-image';
import { RailList } from '@/features/navigation/RailList';

interface HomeSectionProps {
  section: HomeSectionModel;
  onItemPress?: (item: HomeItem) => void;
  onSeeAllPress?: () => void;
  /** Only personalized rails pass this; enables the "not interested" control on each poster. */
  onItemDismiss?: (item: HomeItem) => void;
}

function areHomeSectionPropsEqual(
  previous: HomeSectionProps,
  next: HomeSectionProps,
): boolean {
  return (
    previous.onItemPress === next.onItemPress &&
    previous.onSeeAllPress === next.onSeeAllPress &&
    previous.onItemDismiss === next.onItemDismiss &&
    previous.section.type === next.section.type &&
    previous.section.displayOrder === next.section.displayOrder &&
    previous.section.title === next.section.title &&
    previous.section.items === next.section.items
  );
}

export const HomeSection = memo(function HomeSection({
  section,
  onItemPress,
  onSeeAllPress,
  onItemDismiss,
}: HomeSectionProps) {
  const { t } = useTranslation();
  const variant = getHomeSectionVariant(section.type);
  const localizedTitle = resolveHomeSectionTitle(section.type, section.title, t);
  const headerIcon = resolveHomeSectionHeaderIcon(section.type);

  const posterSize = resolveHomeSectionPosterSize(section.type);

  const renderItem = useCallback(
    ({ item }: { item: HomeItem }) => (
      <HomeContentCard
        item={item}
        onPress={onItemPress}
        posterSize={posterSize}
        onDismiss={onItemDismiss}
      />
    ),
    [onItemDismiss, onItemPress, posterSize],
  );

  const listContentStyle = useMemo(
    () => [styles.listContent, variant === 'continueWatching' && styles.listContentContinue],
    [variant],
  );

  if (section.items.length === 0 && !onSeeAllPress) {
    return null;
  }

  return (
    <View style={styles.container}>
      <HomeSectionHeader
        title={localizedTitle}
        icon={headerIcon}
        onSeeAllPress={onSeeAllPress}
      />
      {section.items.length > 0 ? (
        <RailList
          horizontal
          data={section.items}
          keyExtractor={homeItemKeyExtractor}
          renderItem={renderItem}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={listContentStyle}
          initialNumToRender={layout.horizontalList.initialNumToRender}
          maxToRenderPerBatch={layout.horizontalList.maxToRenderPerBatch}
          windowSize={layout.horizontalList.windowSize}
          getItemLayout={getHomeRailItemLayout}
          nestedScrollEnabled
        />
      ) : null}
    </View>
  );
}, areHomeSectionPropsEqual);

const styles = StyleSheet.create({
  container: {
    marginBottom: layout.sectionGap,
  },
  listContent: {
    paddingHorizontal: layout.screenPaddingHorizontal,
  },
  listContentContinue: {
    paddingHorizontal: layout.screenPaddingHorizontal,
  },
});
