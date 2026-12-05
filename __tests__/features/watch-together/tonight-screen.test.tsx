import { fireEvent, render, screen } from '@testing-library/react-native';
import TonightScreen from '../../../app/(tabs)/(app-shell)/tonight';
import { t } from '../../i18n/i18n-test-utils';

const mockPush = jest.fn();

jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock('@/components/common/Screen', () => ({
  Screen: ({ children }: { children: unknown }) => children,
}));
jest.mock('@/features/details/shared/components/DetailScreenScaffold', () => ({
  DetailBackButton: () => null,
}));

describe('tonight screen', () => {
  beforeEach(() => jest.clearAllMocks());

  it.each([
    ['watchTogether.entry', '/watch-together'],
    ['watchTogether.soloTitle', '/pick-something'],
  ])('%s opens %s', (label, route) => {
    render(<TonightScreen />);

    fireEvent.press(screen.getByRole('button', { name: t(label) }));

    expect(mockPush).toHaveBeenCalledWith(route);
  });
});
