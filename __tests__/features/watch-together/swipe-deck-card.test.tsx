import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { SwipeDeckCard } from '@/features/watch-together/components/SwipeDeckCard';

jest.mock('expo-image', () => ({ Image: () => null }));
jest.mock('react-native-gesture-handler', () => {
  const pan: Record<string, unknown> = new Proxy({}, { get: () => () => pan });
  return {
    Gesture: { Pan: () => pan },
    GestureDetector: ({ children }: { children: unknown }) => children,
  };
});
jest.mock('react-native-reanimated', () => {
  const { View } = jest.requireActual('react-native');
  return {
    __esModule: true,
    default: { View },
    runOnJS: (fn: unknown) => fn,
    useAnimatedStyle: () => ({}),
    useSharedValue: (value: unknown) => ({ value }),
    withSpring: (value: unknown) => value,
  };
});

describe('swipe deck card', () => {
  // On web the poster is an <img>; if it takes the pointer, the browser drags the picture
  // and cancels the swipe.
  it('keeps the poster out of the way of the swipe', () => {
    render(
      <SwipeDeckCard
        candidate={{
          position: 0,
          movieId: 'm0',
          title: 'Film 0',
          year: 2020,
          posterUrl: '/poster.jpg',
          voteAverage: 7,
          overview: null,
        }}
        posterHeight={300}
        onSwipe={jest.fn()}
      />,
    );

    expect(StyleSheet.flatten(screen.getByTestId('watch-room-poster').props.style)).toMatchObject({
      pointerEvents: 'none',
    });
  });
});
