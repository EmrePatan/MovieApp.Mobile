import { useCallback, type ReactNode } from 'react';
import { View } from 'react-native';
import { useIsDesktopWeb, useLayoutWindow } from '@/features/navigation/desktop-layout';
import { spacing } from '@/theme/spacing';

const DESKTOP_TILE_TARGET_WIDTH = 180;

/** Result rows go three across from this content width, two below it. */
const THREE_COLUMN_ROWS_WIDTH = 1200;

/**
 * Column count for a poster or tile grid. Phones keep the given count; desktop web
 * adds columns so tiles stay near their target width.
 */
export function useGridColumns(phoneColumns: number): number {
  const isDesktop = useIsDesktopWeb();
  const { width } = useLayoutWindow();

  if (!isDesktop) {
    return phoneColumns;
  }

  const fitting = Math.floor((width - spacing.lg * 2) / DESKTOP_TILE_TARGET_WIDTH);
  return Math.max(phoneColumns, fitting);
}

/**
 * Lays a one-per-line result list out in columns on desktop web. Pass `columns` to the
 * FlatList as `numColumns` and in its `key` (FlatList cannot change the count in
 * place), and wrap each rendered row in `renderCell`.
 */
export function useDesktopRowGrid() {
  const isDesktop = useIsDesktopWeb();
  const { width } = useLayoutWindow();
  const columns = !isDesktop ? 1 : width >= THREE_COLUMN_ROWS_WIDTH ? 3 : 2;

  const renderCell = useCallback(
    (row: ReactNode) =>
      columns > 1 ? (
        <View style={{ width: `${100 / columns}%` }}>{row}</View>
      ) : (
        <>{row}</>
      ),
    [columns],
  );

  return { columns, renderCell };
}
