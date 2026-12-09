import { useRef } from 'react';
import { FlatList, ScrollView, View, type FlatListProps, type ScrollViewProps } from 'react-native';
import { useIsDesktopWeb } from '@/features/navigation/desktop-layout';
import { useRailArrows } from '@/features/navigation/useRailArrows';

/**
 * Horizontal poster rail. Touch screens swipe it; a mouse cannot, so desktop web
 * adds previous / next buttons. Everywhere else this is a plain FlatList.
 */
export function RailList<ItemT>(props: FlatListProps<ItemT>) {
  const isDesktop = useIsDesktopWeb();

  if (!isDesktop) {
    return <FlatList {...props} horizontal />;
  }

  return <DesktopRailList {...props} />;
}

function DesktopRailList<ItemT>({
  onScroll,
  onLayout,
  onContentSizeChange,
  ...props
}: FlatListProps<ItemT>) {
  const listRef = useRef<FlatList<ItemT>>(null);
  const { scrollProps, arrows } = useRailArrows(
    (offset) => listRef.current?.scrollToOffset({ offset, animated: true }),
    { onScroll, onLayout, onContentSizeChange },
  );

  return (
    <View>
      <FlatList {...props} {...scrollProps} ref={listRef} horizontal />
      {arrows}
    </View>
  );
}

/** Same as RailList, for rails built from a ScrollView. */
export function RailScrollView(props: ScrollViewProps) {
  const isDesktop = useIsDesktopWeb();

  if (!isDesktop) {
    return <ScrollView {...props} horizontal />;
  }

  return <DesktopRailScrollView {...props} />;
}

function DesktopRailScrollView({
  onScroll,
  onLayout,
  onContentSizeChange,
  ...props
}: ScrollViewProps) {
  const scrollRef = useRef<ScrollView>(null);
  const { scrollProps, arrows } = useRailArrows(
    (x) => scrollRef.current?.scrollTo({ x, animated: true }),
    { onScroll, onLayout, onContentSizeChange },
  );

  return (
    <View>
      <ScrollView {...props} {...scrollProps} ref={scrollRef} horizontal />
      {arrows}
    </View>
  );
}
