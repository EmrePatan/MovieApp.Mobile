import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { useDailyGuess } from '@/features/daily-guess/hooks/useDailyGuess';
import type { DailyGuessState } from '@/features/daily-guess/types';
import DailyGuessScreen from '../../../app/(tabs)/(app-shell)/daily-guess';

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn(), back: jest.fn() }),
  useSegments: jest.fn(() => []),
}));


jest.mock('@/config/app-web-url', () => ({
  getAppWebBaseUrl: () => 'https://moviecaveapp.test',
}));

jest.mock('@/features/daily-guess/hooks/useDailyGuess', () => ({
  useDailyGuess: jest.fn(),
  useDailyGuessSearch: () => ({
    data: [{ movieId: 'm-9', title: 'Some Film', year: 2001 }],
  }),
}));

const sceneClue = {
  stage: 1,
  kind: 'scene' as const,
  imageDataUri: 'data:image/jpeg;base64,AAAA',
  values: null,
  number: null,
  countryCode: null,
  languageCode: null,
  text: null,
};

function game(state: DailyGuessState | null, overrides: Record<string, unknown> = {}) {
  return {
    date: '2026-12-02',
    state,
    stats: { played: 0, wins: 0, streak: 0, best: 0, last: '', lastWin: '' },
    isLoading: false,
    loadError: null,
    reload: jest.fn(),
    refreshDate: jest.fn(),
    submitGuess: jest.fn(),
    skip: jest.fn(),
    isSubmitting: false,
    actionError: null,
    clearActionError: jest.fn(),
    ...overrides,
  };
}

const inProgress: DailyGuessState = {
  date: '2026-12-02',
  number: 2,
  maxGuesses: 6,
  status: 'inProgress',
  guesses: [],
  clues: [sceneClue],
  answer: null,
};

describe('DailyGuessScreen', () => {
  it('starts with one clue, the guess box and no answer', () => {
    (useDailyGuess as jest.Mock).mockReturnValue(game(inProgress));

    render(<DailyGuessScreen />);

    expect(screen.getByText('Movie of the Day')).toBeTruthy();
    expect(screen.getByText('No. 2')).toBeTruthy();
    expect(screen.getByLabelText('A heavily blurred scene from the film')).toBeTruthy();
    expect(screen.getByTestId('daily-guess-input')).toBeTruthy();
    expect(screen.queryByTestId('daily-guess-result')).toBeNull();
  });

  it('only lets a listed film be guessed, then sends that film', () => {
    const submitGuess = jest.fn();
    (useDailyGuess as jest.Mock).mockReturnValue(game(inProgress, { submitGuess }));

    render(<DailyGuessScreen />);
    fireEvent.changeText(screen.getByTestId('daily-guess-input'), 'some');
    fireEvent.press(screen.getByText('Guess'));
    expect(submitGuess).not.toHaveBeenCalled();

    fireEvent.press(screen.getByLabelText('Some Film (2001)'));
    fireEvent.press(screen.getByText('Guess'));

    expect(submitGuess).toHaveBeenCalledWith('m-9');
  });

  it('skips with the skip button', () => {
    const skip = jest.fn();
    (useDailyGuess as jest.Mock).mockReturnValue(game(inProgress, { skip }));

    render(<DailyGuessScreen />);
    fireEvent.press(screen.getByText('Skip and show the next clue'));

    expect(skip).toHaveBeenCalledTimes(1);
  });

  it('offers to give up on the last slot', () => {
    const last: DailyGuessState = {
      ...inProgress,
      guesses: Array.from({ length: 5 }, () => ({
        result: 'wrong' as const,
        movieId: 'x',
        title: 'Wrong',
        year: 2000,
      })),
    };
    (useDailyGuess as jest.Mock).mockReturnValue(game(last));

    render(<DailyGuessScreen />);

    expect(screen.getByText('Give up')).toBeTruthy();
  });

  it('shows the result with a spoiler-free share text once the game is over', () => {
    const won: DailyGuessState = {
      ...inProgress,
      status: 'won',
      guesses: [
        { result: 'wrong', movieId: 'a', title: 'Wrong One', year: 2000 },
        { result: 'correct', movieId: 'b', title: 'The Answer', year: 1999 },
      ],
      answer: { movieId: 'b', title: 'The Answer', year: 1999, posterPath: '/p.jpg' },
    };
    (useDailyGuess as jest.Mock).mockReturnValue(game(won));

    render(<DailyGuessScreen />);

    expect(screen.getByTestId('daily-guess-result')).toBeTruthy();
    expect(screen.getByText('You got it!')).toBeTruthy();
    expect(screen.queryByTestId('daily-guess-input')).toBeNull();
    const preview = screen.getByTestId('daily-guess-share-preview');
    const text = JSON.stringify(preview.props.children);
    expect(text).toContain('Movie Cave Daily #2 2/6');
    expect(text).toContain('🟥🟩⬛⬛⬛⬛');
    expect(text).toContain('https://moviecaveapp.test/daily');
    expect(text).not.toContain('The Answer');
    expect(text).not.toContain('Wrong One');
  });

  it('shows an error with a retry when today cannot be loaded', () => {
    const reload = jest.fn();
    (useDailyGuess as jest.Mock).mockReturnValue(game(null, { reload }));

    render(<DailyGuessScreen />);
    fireEvent.press(screen.getByText('Try Again'));

    expect(reload).toHaveBeenCalled();
  });
});
