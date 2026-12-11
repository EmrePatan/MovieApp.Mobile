import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { useRouter } from 'expo-router';
import { PasteLinkButton } from '@/features/share-intake/components/PasteLinkButton';

const mockGetString = jest.fn();
jest.mock('expo-clipboard', () => ({ getStringAsync: () => mockGetString() }));

describe('PasteLinkButton', () => {
  const push = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    (useRouter as jest.Mock).mockReturnValue({ push });
  });

  it('opens share intake with the clipboard text', async () => {
    mockGetString.mockResolvedValue('  https://www.imdb.com/title/tt0113277/  ');
    render(<PasteLinkButton />);

    fireEvent.press(screen.getByText('Add from link'));

    await waitFor(() =>
      expect(push).toHaveBeenCalledWith({
        pathname: '/share-intake',
        params: { text: 'https://www.imdb.com/title/tt0113277/' },
      }),
    );
  });

  it('says so when the clipboard is empty and does not navigate', async () => {
    mockGetString.mockResolvedValue('   ');
    render(<PasteLinkButton />);

    fireEvent.press(screen.getByText('Add from link'));

    expect(await screen.findByText(/clipboard is empty/i)).toBeTruthy();
    expect(push).not.toHaveBeenCalled();
  });

  it('reports a clipboard failure', async () => {
    mockGetString.mockRejectedValue(new Error('denied'));
    render(<PasteLinkButton />);

    fireEvent.press(screen.getByText('Add from link'));

    expect(await screen.findByText('Could not read the clipboard.')).toBeTruthy();
    expect(push).not.toHaveBeenCalled();
  });
});
