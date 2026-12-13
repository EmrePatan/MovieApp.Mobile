import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useIsDesktopWeb } from '@/features/navigation/desktop-layout';

/** Readable width for one-column screens (inboxes, forms, single-pick flows) on desktop web. */
export const DESKTOP_COLUMN_MAX_WIDTH = 880;

type DomNode = {
  scrollBy: (options: { top: number }) => void;
  scrollHeight: number;
  clientHeight: number;
  querySelectorAll: (selector: string) => ArrayLike<DomNode>;
};

type WheelEventLike = {
  target: unknown;
  currentTarget: unknown;
  deltaY: number;
};

function isVerticallyScrollable(node: DomNode): boolean {
  const getStyle = (globalThis as { getComputedStyle?: (n: unknown) => { overflowY: string } })
    .getComputedStyle;
  const overflowY = getStyle?.(node)?.overflowY;
  return overflowY === 'auto' || overflowY === 'scroll';
}

/**
 * The column leaves empty margins on both sides, and a mouse wheel over a margin would
 * scroll nothing. Hand it to the first scrollable area inside the column instead.
 */
function forwardMarginWheel(event: WheelEventLike) {
  if (event.target !== event.currentTarget) {
    return;
  }

  const root = event.currentTarget as DomNode;
  const scroller = Array.from(root.querySelectorAll('*')).find(
    (node) => node.scrollHeight > node.clientHeight + 1 && isVerticallyScrollable(node),
  );
  scroller?.scrollBy({ top: event.deltaY });
}

/**
 * Centres a one-column screen body on desktop web. Phones and narrow windows get the
 * children untouched, so the native layout is unchanged.
 */
export function DesktopColumn({ children }: { children: ReactNode }) {
  const isDesktop = useIsDesktopWeb();

  if (!isDesktop) {
    return <>{children}</>;
  }

  const wheelProps = { onWheel: forwardMarginWheel } as object;

  return (
    <View style={styles.outer} {...wheelProps}>
      <View testID="desktop-column" style={styles.column}>
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    flex: 1,
    width: '100%',
  },
  column: {
    flex: 1,
    width: '100%',
    maxWidth: DESKTOP_COLUMN_MAX_WIDTH,
    alignSelf: 'center',
  },
});
