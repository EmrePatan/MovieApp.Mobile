import { Platform, useWindowDimensions } from 'react-native';

/** Web windows at least this wide get the top menu instead of the bottom dock. */
export const DESKTOP_BREAKPOINT = 1024;

/** Widest the screen content grows on desktop; the rest of the window is margin. */
export const DESKTOP_CONTENT_MAX_WIDTH = 1280;

export function useIsDesktopWeb(): boolean {
  const { width } = useWindowDimensions();
  return Platform.OS === 'web' && width >= DESKTOP_BREAKPOINT;
}

/**
 * Window size for sizing screen content. Same as useWindowDimensions, except that on
 * desktop web the width stops at the content column.
 */
export function useLayoutWindow() {
  const window = useWindowDimensions();

  if (Platform.OS !== 'web' || window.width < DESKTOP_BREAKPOINT) {
    return window;
  }

  return { ...window, width: Math.min(window.width, DESKTOP_CONTENT_MAX_WIDTH) };
}
