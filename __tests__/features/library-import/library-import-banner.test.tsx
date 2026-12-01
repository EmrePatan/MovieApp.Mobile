import { fireEvent, render, screen } from '@testing-library/react-native';
import { LibraryImportBanner } from '@/features/library-import/LibraryImportBanner';
import { t } from '../../i18n/i18n-test-utils';

let mockStatus = 'completed';
let mockBusy = false;
const mockRemove = jest.fn();
const mockPush = jest.fn();

jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock('@/features/library-import/useLibraryImport', () => ({
  useLibraryImport: () => ({
    job: { id: 'job-1', status: mockStatus, total: 14, processed: 14, imported: 14, ready: 14 },
    remove: mockRemove,
    isBusy: mockBusy,
  }),
}));

const close = () => screen.queryByRole('button', { name: t('common.dismissMessage') });

describe('library import banner', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockStatus = 'completed';
    mockBusy = false;
  });

  it('closes a finished import without opening the import screen', () => {
    render(<LibraryImportBanner />);

    fireEvent.press(close()!);

    expect(mockRemove).toHaveBeenCalledWith('job-1');
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('does not send a second delete while the first is running', () => {
    mockBusy = true;
    render(<LibraryImportBanner />);

    fireEvent.press(close()!);

    expect(mockRemove).not.toHaveBeenCalled();
  });

  // Deleting an unfinished job cancels the import.
  it.each(['matching', 'awaitingConfirmation', 'importing'])('has no close button while %s', (status) => {
    mockStatus = status;
    render(<LibraryImportBanner />);

    expect(close()).toBeNull();
  });
});
