import { fireEvent, render, renderHook, screen } from '@testing-library/react-native';
import { Dimensions, FlatList, Platform, Text } from 'react-native';
import { useDesktopRowGrid, useGridColumns } from '@/features/navigation/desktop-grid';
import { RailList } from '@/features/navigation/RailList';

const originalOS = Platform.OS;

function setWindow(os: typeof Platform.OS, width: number) {
  Platform.OS = os;
  const size = { width, height: 900, scale: 1, fontScale: 1 };
  Dimensions.set({ window: size, screen: size });
}

function renderRail() {
  return render(
    <RailList
      testID="rail"
      data={['a', 'b']}
      keyExtractor={(item) => item}
      renderItem={({ item }) => <Text>{item}</Text>}
    />,
  );
}

function measureRail(viewport: number, content: number) {
  const list = screen.UNSAFE_getByType(FlatList);
  fireEvent(list, 'layout', { nativeEvent: { layout: { width: viewport } } });
  fireEvent(list, 'contentSizeChange', content, 200);
}

describe('desktop grids and rails', () => {
  afterEach(() => {
    Platform.OS = originalOS;
  });

  it('keeps the phone column count off desktop web and adds columns on it', () => {
    setWindow('ios', 1366);
    expect(renderHook(() => useGridColumns(3)).result.current).toBe(3);
    expect(renderHook(() => useDesktopRowGrid()).result.current.columns).toBe(1);

    setWindow('web', 1920);
    expect(renderHook(() => useGridColumns(3)).result.current).toBe(6);
    expect(renderHook(() => useDesktopRowGrid()).result.current.columns).toBe(3);

    setWindow('web', 1100);
    expect(renderHook(() => useDesktopRowGrid()).result.current.columns).toBe(2);
  });

  it('offers a next arrow only when a desktop rail overflows', () => {
    setWindow('web', 1440);
    renderRail();

    measureRail(800, 800);
    expect(screen.queryByLabelText('Next')).toBeNull();

    measureRail(800, 2000);
    expect(screen.getByLabelText('Next')).toBeTruthy();
    expect(screen.queryByLabelText('Previous')).toBeNull();
  });

  it('adds no arrows on a phone', () => {
    setWindow('ios', 390);
    renderRail();
    measureRail(390, 2000);

    expect(screen.queryByLabelText('Next')).toBeNull();
  });
});
