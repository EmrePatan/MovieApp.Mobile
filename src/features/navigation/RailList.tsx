import { useCallback, useRef, useState } from 'react';
import {
  FlatList,
  View,
  type FlatListProps,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { DesktopArrowButton } from '@/features/navigation/DesktopArrowButton';
import { useIsDesktopWeb } from '@/features/navigation/desktop-layout';

/** One arrow press moves most of the visible row, keeping a card of context. */
const PAGE_RATIO = 0.8;

/**
 * Horizontal poster rail. Touch screens swipe it; a mouse cannot, so desktop web
 * adds previous / next buttons. Everywhere else this is a plain FlatList.
 */
export function RailList<ItemT>(props: FlatListProps<ItemT>) {
  const isDesktop = useIsDesktopWeb();

  if (!isDesktop) {
    return <FlatList {...props} horizontal />;
  }

  return <DesktopRail {...props} />;
}

function DesktopRail<ItemT>({
  onScroll,
  onLayout,
  onContentSizeChange,
  ...props
}: FlatListProps<ItemT>) {
  const listRef = useRef<FlatList<ItemT>>(null);
  const [offset, setOffset] = useState(0);
  const [viewportWidth, setViewportWidth] = useState(0);
  const [contentWidth, setContentWidth] = useState(0);

  const handleScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      setOffset(event.nativeEvent.contentOffset.x);
      onScroll?.(event);
    },
    [onScroll],
  );

  const handleLayout = useCallback(
    (event: LayoutChangeEvent) => {
      setViewportWidth(event.nativeEvent.layout.width);
      onLayout?.(event);
    },
    [onLayout],
  );

  const handleContentSizeChange = useCallback(
    (width: number, height: number) => {
      setContentWidth(width);
      onContentSizeChange?.(width, height);
    },
    [onContentSizeChange],
  );

  const page = (direction: 1 | -1) => {
    const maxOffset = Math.max(0, contentWidth - viewportWidth);
    const next = offset + direction * viewportWidth * PAGE_RATIO;
    listRef.current?.scrollToOffset({
      offset: Math.min(maxOffset, Math.max(0, next)),
      animated: true,
    });
  };

  return (
    <View>
      <FlatList
        {...props}
        ref={listRef}
        horizontal
        onScroll={handleScroll}
        scrollEventThrottle={16}
        onLayout={handleLayout}
        onContentSizeChange={handleContentSizeChange}
      />
      {offset > 1 ? <DesktopArrowButton direction="previous" onPress={() => page(-1)} /> : null}
      {offset + viewportWidth < contentWidth - 1 ? (
        <DesktopArrowButton direction="next" onPress={() => page(1)} />
      ) : null}
    </View>
  );
}
