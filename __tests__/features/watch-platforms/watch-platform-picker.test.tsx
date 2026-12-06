import { fireEvent, render } from '@testing-library/react-native';
import { WatchPlatformPicker } from '@/features/watch-platforms/WatchPlatformPicker';

let mockSavedIds: number[] = [];

const mockProviders = Array.from({ length: 12 }, (_, index) => ({
  providerId: 100 + index,
  name: `Service ${index}`,
  logoPath: null,
  displayPriority: index,
}));

jest.mock('@/features/regions/hooks/useRegionalPreference', () => ({
  useRegionalPreference: () => ({ region: 'DE', isHydrated: true }),
}));
jest.mock('@/features/discovery/hooks/useDiscoveryWatchProviders', () => ({
  useDiscoveryWatchProviders: () => ({
    data: { providers: mockProviders },
    isError: false,
    refetch: jest.fn(),
  }),
}));
jest.mock('@/features/discovery/components/WatchProviderLogo', () => ({
  WatchProviderLogo: () => null,
}));
jest.mock('@/features/watch-platforms/watch-platforms', () => ({
  ...jest.requireActual('@/features/watch-platforms/watch-platforms'),
  useWatchPlatforms: () => ({
    data: { providerIds: mockSavedIds },
    isError: false,
    refetch: jest.fn(),
  }),
  useUpdateWatchPlatforms: () => ({ mutate: jest.fn(), isError: false }),
}));

describe('WatchPlatformPicker first rows', () => {
  beforeEach(() => {
    mockSavedIds = [];
  });

  it('shows every service when no first-rows limit is given', () => {
    const view = render(<WatchPlatformPicker />);

    expect(view.getAllByRole('checkbox')).toHaveLength(12);
    expect(view.queryByTestId('watch-platforms-more')).toBeNull();
  });

  it('shows the first services and reveals the rest on request', () => {
    const view = render(<WatchPlatformPicker initialCount={9} moreLabel="Show more" />);

    expect(view.getAllByRole('checkbox')).toHaveLength(9);
    fireEvent.press(view.getByTestId('watch-platforms-more'));

    expect(view.getAllByRole('checkbox')).toHaveLength(12);
    expect(view.queryByTestId('watch-platforms-more')).toBeNull();
  });

  it('never hides a saved service behind the link', () => {
    mockSavedIds = [111];
    const view = render(<WatchPlatformPicker initialCount={9} moreLabel="Show more" />);

    expect(view.getAllByRole('checkbox')).toHaveLength(10);
    expect(view.getByTestId('watch-platform-111')).toBeTruthy();
  });
});
