import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { I18nextProvider } from 'react-i18next';
import ConnectionsScreen from '../../../app/profile/connections';
import { renderWithProviders } from '../../utils/render-with-providers';
import { i18n } from '@/i18n';
import {
  useConnectMediaProvider,
  useDisconnectMediaConnection,
  useMediaConnections,
  useRotateMediaConnection,
} from '@/features/media-connections/useMediaConnections';

jest.mock('expo-router', () => ({
  useRouter: () => ({ back: jest.fn(), canGoBack: () => true }),
}));

jest.mock('@/features/media-connections/useMediaConnections', () => ({
  useMediaConnections: jest.fn(),
  useConnectMediaProvider: jest.fn(),
  useRotateMediaConnection: jest.fn(),
  useDisconnectMediaConnection: jest.fn(),
}));

jest.mock('@/features/details/shared/components/DetailScreenScaffold', () => ({
  DetailBackButton: () => null,
}));

function renderScreen() {
  return renderWithProviders(
    <I18nextProvider i18n={i18n}>
      <ConnectionsScreen />
    </I18nextProvider>,
  );
}

describe('ConnectionsScreen', () => {
  const connectMutate = jest.fn();
  const rotateMutate = jest.fn();
  const disconnectMutate = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    (useConnectMediaProvider as jest.Mock).mockReturnValue({
      mutate: connectMutate,
      isPending: false,
    });
    (useRotateMediaConnection as jest.Mock).mockReturnValue({
      mutate: rotateMutate,
      isPending: false,
    });
    (useDisconnectMediaConnection as jest.Mock).mockReturnValue({
      mutate: disconnectMutate,
      isPending: false,
    });
  });

  it('shows Plex Pass note and connect CTA when disconnected', () => {
    (useMediaConnections as jest.Mock).mockReturnValue({
      data: { items: [] },
      isLoading: false,
      isError: false,
      refetch: jest.fn(),
    });

    renderScreen();

    expect(screen.getByText(/Plex Pass/i)).toBeTruthy();
    fireEvent.press(screen.getByText(/Connect Plex|Plex bağla/i));
    expect(connectMutate).toHaveBeenCalledWith('plex', expect.any(Object));
  });

  it('shows linked state and webhook URL after connect success', async () => {
    (useMediaConnections as jest.Mock).mockReturnValue({
      data: {
        items: [
          {
            provider: 'plex',
            linkedAtUtc: '2026-11-29T00:00:00Z',
            lastEventAtUtc: null,
          },
        ],
      },
      isLoading: false,
      isError: false,
      refetch: jest.fn(),
    });

    connectMutate.mockImplementation((_provider, options) => {
      options?.onSuccess?.({
        provider: 'plex',
        webhookUrl: 'https://api.example.com/api/webhooks/plex/secret-token',
        webhookToken: 'secret-token',
        linkedAtUtc: '2026-11-29T00:00:00Z',
      });
    });

    // Start disconnected then connect to surface credentials panel
    (useMediaConnections as jest.Mock).mockReturnValue({
      data: { items: [] },
      isLoading: false,
      isError: false,
      refetch: jest.fn(),
    });

    renderScreen();
    fireEvent.press(screen.getByText(/Connect Plex|Plex bağla/i));

    await waitFor(() => {
      expect(screen.getByText(/api\.example\.com\/api\/webhooks\/plex\/secret-token/)).toBeTruthy();
    });
  });
});
