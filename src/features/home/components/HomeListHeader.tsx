import { memo } from 'react';
import { HomeHeroCarousel } from './HomeHeroCarousel';
import { ColdHomeWelcome } from './ColdHomeWelcome';
import type { HomeItem } from '../types';
import { areHomeItemsVisuallyEqual } from '../utils/home-list-keys';
import { useIsDesktopWeb } from '@/features/navigation/desktop-layout';
import { HomeDesktopHero } from './HomeDesktopHero';

interface HomeListHeaderProps {
  heroItems: HomeItem[];
  showColdWelcome: boolean;
  onItemPress: (item: HomeItem) => void;
  onExplorePress: () => void;
  isScreenFocused?: boolean;
}

function areHomeListHeaderPropsEqual(
  previous: HomeListHeaderProps,
  next: HomeListHeaderProps,
): boolean {
  if (
    previous.showColdWelcome !== next.showColdWelcome ||
    previous.onItemPress !== next.onItemPress ||
    previous.onExplorePress !== next.onExplorePress ||
    previous.isScreenFocused !== next.isScreenFocused ||
    previous.heroItems.length !== next.heroItems.length
  ) {
    return false;
  }

  return previous.heroItems.every((item, index) =>
    areHomeItemsVisuallyEqual(item, next.heroItems[index]),
  );
}

export const HomeListHeader = memo(function HomeListHeader({
  heroItems,
  showColdWelcome,
  onItemPress,
  onExplorePress,
  isScreenFocused = true,
}: HomeListHeaderProps) {
  const isDesktop = useIsDesktopWeb();

  if (showColdWelcome && heroItems.length === 0) {
    return <ColdHomeWelcome onExplorePress={onExplorePress} />;
  }

  if (heroItems.length === 0) {
    return null;
  }

  if (isDesktop) {
    return (
      <HomeDesktopHero
        items={heroItems}
        onItemPress={onItemPress}
        isScreenFocused={isScreenFocused}
      />
    );
  }

  return (
    <HomeHeroCarousel
      items={heroItems}
      filterKey="all"
      onItemPress={onItemPress}
      isScreenFocused={isScreenFocused}
    />
  );
}, areHomeListHeaderPropsEqual);
