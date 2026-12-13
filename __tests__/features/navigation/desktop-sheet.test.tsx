import { renderHook } from '@testing-library/react-native';
import { Dimensions, Platform } from 'react-native';
import { useDesktopSheetStyle } from '@/components/layout/desktop-sheet';
import { DESKTOP_WEB_CSS, installWebDesktopStyles } from '@/utils/web-desktop-styles';

const originalOS = Platform.OS;

function setWindow(os: typeof Platform.OS, width: number) {
  Platform.OS = os;
  const size = { width, height: 900, scale: 1, fontScale: 1 };
  Dimensions.set({ window: size, screen: size });
}

describe('desktop sheets', () => {
  afterEach(() => {
    Platform.OS = originalOS;
  });

  it('centres a sheet on wide web windows and leaves phones alone', () => {
    setWindow('web', 1440);
    const style = renderHook(() => useDesktopSheetStyle()).result.current;
    expect(style).toMatchObject({ position: 'absolute', margin: 'auto', maxWidth: 560 });

    setWindow('web', 400);
    expect(renderHook(() => useDesktopSheetStyle()).result.current).toBeNull();

    setWindow('ios', 1366);
    expect(renderHook(() => useDesktopSheetStyle()).result.current).toBeNull();
  });
});

describe('desktop web styles', () => {
  afterEach(() => {
    Platform.OS = originalOS;
  });

  it('injects the stylesheet once on web', () => {
    Platform.OS = 'web';
    const appended: unknown[] = [];
    const existing = new Map<string, unknown>();
    const fakeDocument = {
      getElementById: (id: string) => existing.get(id) ?? null,
      createElement: () => ({ id: '', textContent: '' }),
      head: {
        appendChild: (element: { id: string }) => {
          appended.push(element);
          existing.set(element.id, element);
        },
      },
    };
    (globalThis as { document?: unknown }).document = fakeDocument;

    try {
      installWebDesktopStyles();
      installWebDesktopStyles();
      expect(appended).toHaveLength(1);
      expect((appended[0] as { textContent: string }).textContent).toBe(DESKTOP_WEB_CSS);
    } finally {
      delete (globalThis as { document?: unknown }).document;
    }
  });

  it('does nothing on native', () => {
    Platform.OS = 'ios';
    expect(() => installWebDesktopStyles()).not.toThrow();
  });
});
