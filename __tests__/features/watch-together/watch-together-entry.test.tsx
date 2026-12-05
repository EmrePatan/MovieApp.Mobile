import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { Share } from 'react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import WatchTogetherScreen from '../../../app/(tabs)/(app-shell)/watch-together';
import { t } from '../../i18n/i18n-test-utils';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));

const mockCreate = jest.fn();
const mockSave = jest.fn();
jest.mock('@/features/watch-together/watch-together-api', () => ({
  watchTogetherApi: {
    create: (...args: unknown[]) => mockCreate(...args),
    listMine: () => Promise.resolve([]),
    remove: jest.fn(),
  },
}));
jest.mock('@/features/watch-together/watch-room-storage', () => ({
  createParticipantKey: () => 'key',
  listStoredWatchRooms: () => Promise.resolve([]),
  saveWatchRoom: (...args: unknown[]) => mockSave(...args),
}));
jest.mock('@/features/regions/hooks/useRegionalPreference', () => ({
  useRegionalPreference: () => ({ region: 'TR', isHydrated: true }),
}));
jest.mock('@/features/details/shared/components/DetailScreenScaffold', () => ({
  DetailBackButton: () => null,
}));
jest.mock('@/features/watch-together/components/RoomHero', () => {
  const { Text } = require('react-native');
  return { RoomHero: ({ title }: { title: string }) => <Text>{title}</Text> };
});

function renderEntry() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <WatchTogetherScreen />
    </QueryClientProvider>,
  );
}

describe('watch together entry screen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockCreate.mockResolvedValue({
      roomId: 'r1',
      inviteToken: 'tok',
      inviteUrl: 'https://example.test/watch/tok',
    });
  });

  it('opens no room until the host taps to send the invite', async () => {
    renderEntry();

    await screen.findByRole('button', { name: t('watchTogether.invite') });
    expect(mockCreate).not.toHaveBeenCalled();
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('creates the room, opens the share sheet with the link, then enters the room', async () => {
    const share = jest.spyOn(Share, 'share').mockResolvedValue({ action: 'sharedAction' });
    renderEntry();

    fireEvent.press(await screen.findByRole('button', { name: t('watchTogether.invite') }));

    await waitFor(() => expect(mockPush).toHaveBeenCalled());
    expect(mockCreate).toHaveBeenCalledTimes(1);
    expect(mockSave).toHaveBeenCalledWith(expect.objectContaining({ token: 'tok', roomId: 'r1' }));
    expect(share).toHaveBeenCalledWith({
      message: t('watchTogether.shareMessage', { url: 'https://example.test/watch/tok' }),
    });
  });

  it('still enters the room when sharing is not possible, where the link can be copied', async () => {
    jest.spyOn(Share, 'share').mockRejectedValue(Object.assign(new Error('x'), { name: 'Error' }));
    renderEntry();

    fireEvent.press(await screen.findByRole('button', { name: t('watchTogether.invite') }));

    await waitFor(() => expect(mockPush).toHaveBeenCalled());
  });
});
