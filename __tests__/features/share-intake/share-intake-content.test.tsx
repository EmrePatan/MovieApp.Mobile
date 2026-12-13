import { fireEvent, render, screen } from '@testing-library/react-native';
import { ApiError } from '@/api/errors';
import { ShareIntakeContent } from '@/features/share-intake/components/ShareIntakeContent';
import type { ResolveLinkResponse } from '@/features/share-intake/types';

jest.mock('@/features/watchlists/components/AddToWatchlistButton', () => {
  const { Text } = require('react-native');
  return {
    AddToWatchlistButton: ({ contentType, contentId }: { contentType: string; contentId: string }) => (
      <Text testID={`add-${contentId}`}>{`add ${contentType}`}</Text>
    ),
  };
});

jest.mock('@/components/common/PosterImage', () => ({ PosterImage: () => null }));

const handlers = () => ({
  onRetry: jest.fn(),
  onOpen: jest.fn(),
  onSearch: jest.fn(),
  onClose: jest.fn(),
});

const candidate = (id: string, title: string, kind: 'movie' | 'tv' = 'movie') => ({
  kind,
  id,
  title,
  year: 1995,
  posterPath: null,
  confidence: 'exact' as const,
});

function renderContent(
  props: Partial<React.ComponentProps<typeof ShareIntakeContent>> & { data?: ResolveLinkResponse },
) {
  const fns = handlers();
  render(
    <ShareIntakeContent
      hasText
      isLoading={false}
      error={null}
      data={undefined}
      {...fns}
      {...props}
    />,
  );
  return fns;
}

describe('ShareIntakeContent states', () => {
  it('shows an empty state when nothing was shared', () => {
    const fns = renderContent({ hasText: false });

    expect(screen.getByTestId('share-intake-empty')).toBeTruthy();
    fireEvent.press(screen.getByText('Close'));
    expect(fns.onClose).toHaveBeenCalled();
  });

  it('shows loading while resolving', () => {
    renderContent({ isLoading: true });

    expect(screen.getByTestId('share-intake-loading')).toBeTruthy();
    expect(screen.getByText('Finding the title…')).toBeTruthy();
  });

  it('shows an error with retry', () => {
    const fns = renderContent({ error: new Error('boom') });

    expect(screen.getByTestId('share-intake-error')).toBeTruthy();
    fireEvent.press(screen.getByText('Try Again'));
    expect(fns.onRetry).toHaveBeenCalled();
  });

  it('explains a rate limit', () => {
    renderContent({
      error: new ApiError({ kind: 'rate_limited', status: 429, userMessage: 'x', message: 'x' } as never),
    });

    expect(screen.getByText('Too many lookups. Wait a minute and try again.')).toBeTruthy();
  });

  it('offers a prefilled search when nothing matched', () => {
    const fns = renderContent({
      data: { status: 'notFound', source: 'text', query: 'Heatt', candidates: [] },
    });

    expect(screen.getByTestId('share-intake-not-found')).toBeTruthy();
    fireEvent.press(screen.getByText('Search for “Heatt”'));
    expect(fns.onSearch).toHaveBeenCalledWith('Heatt');
  });

  it('offers a plain search for an unsupported link', () => {
    const fns = renderContent({
      data: { status: 'unsupported', source: null, query: null, candidates: [] },
    });

    expect(screen.getByTestId('share-intake-unsupported')).toBeTruthy();
    fireEvent.press(screen.getByText('Search for it'));
    expect(fns.onSearch).toHaveBeenCalledWith(null);
  });

  it('shows one match with add and open actions', () => {
    const match = candidate('movie-1', 'Heat');
    const fns = renderContent({
      data: { status: 'matched', source: 'imdb', query: 'Heat', candidates: [match] },
    });

    expect(screen.getByText('Heat')).toBeTruthy();
    expect(screen.getByTestId('add-movie-1')).toBeTruthy();
    fireEvent.press(screen.getByText('Open details'));
    expect(fns.onOpen).toHaveBeenCalledWith(match);
  });

  it('lists several candidates to choose from', () => {
    const fns = renderContent({
      data: {
        status: 'candidates',
        source: 'text',
        query: 'Heat',
        candidates: [candidate('a', 'Heatwave'), candidate('b', 'Heat Seekers', 'tv')],
      },
    });

    expect(screen.getByText('Which one did you mean?')).toBeTruthy();
    expect(screen.getByText('Heatwave')).toBeTruthy();
    expect(screen.getByText('add tv')).toBeTruthy();
    fireEvent.press(screen.getAllByText('Open details')[1]);
    expect(fns.onOpen).toHaveBeenCalledWith(expect.objectContaining({ id: 'b' }));
  });
});
