import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Share } from 'react-native';
import { toQR } from 'toqr';
import { InsightsShareSheet } from '@/features/insights/components/InsightsShareSheet';
import { insightsV3Fixture } from '@/features/insights/utils/insights-fixtures';
import { formatMovieDnaDisplayTitle } from '@/features/insights/utils/insights-format';
import { trackProductMetric } from '@/features/metrics/track-product-metric';
import { buildQrPath } from '@/features/sharing/components/AppDownloadQr';

jest.mock('@/features/metrics/track-product-metric', () => ({
  trackProductMetric: jest.fn(),
}));

const mockCaptureRef = jest.fn();
jest.mock('react-native-view-shot', () => ({
  captureRef: (...args: unknown[]) => mockCaptureRef(...args),
}));

const mockShareAsync = jest.fn();
jest.mock('expo-sharing', () => ({
  isAvailableAsync: () => Promise.resolve(true),
  shareAsync: (...args: unknown[]) => mockShareAsync(...args),
}));

const mockSetStringAsync = jest.fn((_text: string) => Promise.resolve(true));
jest.mock('expo-clipboard', () => ({
  setStringAsync: (text: string) => mockSetStringAsync(text),
}));

const DOWNLOAD_URL = 'https://moviecaveapp.com/app/?ref=dna';

describe('InsightsShareSheet (Movie DNA card)', () => {
  const renderSheet = () =>
    render(
      <InsightsShareSheet visible onClose={jest.fn()} insights={insightsV3Fixture} year={2026} />,
    );

  beforeEach(() => {
    jest.clearAllMocks();
    mockCaptureRef.mockResolvedValue('file:///dna.png');
    mockShareAsync.mockResolvedValue(undefined);
  });

  it('prints the QR code, the download address and the clipboard hint', () => {
    renderSheet();
    expect(screen.getByTestId('insights-share-qr', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.getByText('moviecaveapp.com/app')).toBeTruthy();
    expect(screen.getByTestId('insights-share-copy-hint')).toBeTruthy();
  });

  it('copies the caption, shares the image and counts dna_card_shared once', async () => {
    renderSheet();

    await act(async () => {
      fireEvent.press(screen.getByTestId('insights-share-cta'));
    });

    expect(mockShareAsync).toHaveBeenCalledWith('file:///dna.png', { mimeType: 'image/png' });
    const caption = mockSetStringAsync.mock.calls[0][0];
    expect(caption).toContain(formatMovieDnaDisplayTitle(insightsV3Fixture.movieDna));
    expect(caption).toContain(DOWNLOAD_URL);
    expect(trackProductMetric).toHaveBeenCalledTimes(1);
    expect(trackProductMetric).toHaveBeenCalledWith('dna_card_shared');
  });

  it('still shares the image when the clipboard module is missing', async () => {
    mockSetStringAsync.mockImplementationOnce(() => Promise.reject(new Error('no ExpoClipboard')));
    renderSheet();

    await act(async () => {
      fireEvent.press(screen.getByTestId('insights-share-cta'));
    });

    expect(mockShareAsync).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('insights-share-failure')).toBeNull();
  });

  it('falls back to text with the link and does not count a dismissed sheet', async () => {
    const spy = jest.spyOn(Share, 'share').mockResolvedValue({ action: Share.dismissedAction });
    mockCaptureRef.mockRejectedValue(new Error('capture broke'));
    renderSheet();

    await act(async () => {
      fireEvent.press(screen.getByTestId('insights-share-cta'));
    });

    expect((spy.mock.calls[0][0] as { message: string }).message).toContain(DOWNLOAD_URL);
    expect(trackProductMetric).not.toHaveBeenCalled();
    spy.mockRestore();
  });
});

describe('buildQrPath', () => {
  it('draws one square per dark module of the encoded link', () => {
    const modules = toQR(DOWNLOAD_URL);
    const { size, path } = buildQrPath(modules);
    const dark = modules.reduce((count, value) => count + (value ? 1 : 0), 0);

    expect(size * size).toBe(modules.length);
    expect(path.match(/M/g)).toHaveLength(dark);
    // Top-left finder pattern starts at the quiet-zone offset.
    expect(path.startsWith('M4 4h1v1h-1z')).toBe(true);
  });
});
