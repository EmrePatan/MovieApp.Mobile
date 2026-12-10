import { render } from '@testing-library/react-native';
import { Dimensions, Platform, Text, View } from 'react-native';
import {
  DESKTOP_COLUMN_MAX_WIDTH,
  DesktopColumn,
} from '@/components/layout/DesktopColumn';

const originalOS = Platform.OS;

function setWindow(os: typeof Platform.OS, width: number) {
  Platform.OS = os;
  const size = { width, height: 900, scale: 1, fontScale: 1 };
  Dimensions.set({ window: size, screen: size });
}

function renderColumn() {
  return render(
    <View testID="parent">
      <DesktopColumn>
        <Text>body</Text>
      </DesktopColumn>
    </View>,
  );
}

describe('DesktopColumn', () => {
  afterEach(() => {
    Platform.OS = originalOS;
  });

  it('adds no wrapper on phones, so native layouts stay as they were', () => {
    setWindow('ios', 1366);
    const { queryByTestId, getByText } = renderColumn();

    expect(queryByTestId('desktop-column')).toBeNull();
    expect(getByText('body')).toBeTruthy();
  });

  it('centres the body in a capped column on desktop web', () => {
    setWindow('web', 1440);
    const { getByTestId } = renderColumn();

    expect(getByTestId('desktop-column').props.style).toMatchObject({
      maxWidth: DESKTOP_COLUMN_MAX_WIDTH,
      alignSelf: 'center',
      width: '100%',
    });
  });
});
