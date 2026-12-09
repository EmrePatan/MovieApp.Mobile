import { useMemo } from 'react';
import { useLayoutWindow } from '@/features/navigation/desktop-layout';
import {
  type DiscoverHubRailTileSize,
  resolveDiscoverHubRailTileSize,
} from './discover-hub-rail-tile';

export function useDiscoverHubRailTileSize(): DiscoverHubRailTileSize {
  const { width: windowWidth } = useLayoutWindow();
  return useMemo(() => resolveDiscoverHubRailTileSize(windowWidth), [windowWidth]);
}
