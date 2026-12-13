import { renderHook } from '@testing-library/react-native';
import { Dimensions, Platform } from 'react-native';
import {
  DESKTOP_BREAKPOINT,
  DESKTOP_CONTENT_MAX_WIDTH,
  useIsDesktopWeb,
  useLayoutWindow,
} from '@/features/navigation/desktop-layout';

const originalOS = Platform.OS;

function setWindow(os: typeof Platform.OS, width: number) {
  Platform.OS = os;
  const size = { width, height: 900, scale: 1, fontScale: 1 };
  Dimensions.set({ window: size, screen: size });
}

describe('desktop web layout', () => {
  afterEach(() => {
    Platform.OS = originalOS;
  });

  it('turns on only for wide web windows', () => {
    setWindow('web', DESKTOP_BREAKPOINT);
    expect(renderHook(() => useIsDesktopWeb()).result.current).toBe(true);

    setWindow('web', DESKTOP_BREAKPOINT - 1);
    expect(renderHook(() => useIsDesktopWeb()).result.current).toBe(false);

    setWindow('ios', 1366);
    expect(renderHook(() => useIsDesktopWeb()).result.current).toBe(false);
  });

  it('caps the layout width on desktop web and nowhere else', () => {
    setWindow('web', 1920);
    expect(renderHook(() => useLayoutWindow()).result.current.width).toBe(
      DESKTOP_CONTENT_MAX_WIDTH,
    );

    setWindow('web', 1100);
    expect(renderHook(() => useLayoutWindow()).result.current.width).toBe(1100);

    setWindow('ios', 1366);
    expect(renderHook(() => useLayoutWindow()).result.current.width).toBe(1366);
  });
});
