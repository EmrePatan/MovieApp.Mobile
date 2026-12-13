import { useCallback, useState, type ReactNode } from 'react';
import type { LayoutChangeEvent, NativeScrollEvent, NativeSyntheticEvent } from 'react-native';
import { DesktopArrowButton } from '@/features/navigation/DesktopArrowButton';

/** One arrow press moves most of the visible row, keeping a card of context. */
const PAGE_RATIO = 0.8;

interface RailListeners {
  onScroll?: (event: NativeSyntheticEvent<NativeScrollEvent>) => void;
  onLayout?: (event: LayoutChangeEvent) => void;
  onContentSizeChange?: (width: number, height: number) => void;
}

/**
 * Previous / next buttons for a horizontal scroller. Spread `scrollProps` on the
 * scroller (they call through to any listeners it already had) and render `arrows`
 * next to it.
 */
export function useRailArrows(
  scrollToOffset: (offset: number) => void,
  listeners: RailListeners,
): {
  scrollProps: Required<RailListeners> & { scrollEventThrottle: number };
  arrows: ReactNode;
} {
  const [offset, setOffset] = useState(0);
  const [viewportWidth, setViewportWidth] = useState(0);
  const [contentWidth, setContentWidth] = useState(0);
  const { onScroll, onLayout, onContentSizeChange } = listeners;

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
    scrollToOffset(Math.min(maxOffset, Math.max(0, next)));
  };

  return {
    scrollProps: {
      onScroll: handleScroll,
      onLayout: handleLayout,
      onContentSizeChange: handleContentSizeChange,
      scrollEventThrottle: 16,
    },
    arrows: (
      <>
        {offset > 1 ? <DesktopArrowButton direction="previous" onPress={() => page(-1)} /> : null}
        {offset + viewportWidth < contentWidth - 1 ? (
          <DesktopArrowButton direction="next" onPress={() => page(1)} />
        ) : null}
      </>
    ),
  };
}
