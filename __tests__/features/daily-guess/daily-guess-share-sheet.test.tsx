import React from 'react';
import { render, screen } from '@testing-library/react-native';
import { DailyGuessShareSheet } from '@/features/daily-guess/components/DailyGuessShareSheet';
import type { DailyGuessClue, DailyGuessState } from '@/features/daily-guess/types';

const scene = (stage: number, imageDataUri: string | null): DailyGuessClue => ({
  stage,
  kind: 'scene',
  imageDataUri,
  values: null,
  number: null,
  countryCode: null,
  languageCode: null,
  text: null,
});

function renderSheet(clues: DailyGuessClue[]) {
  const state: DailyGuessState = {
    date: '2026-12-02',
    number: 2,
    maxGuesses: 6,
    status: 'lost',
    guesses: [],
    clues,
    answer: null,
  };

  render(
    <DailyGuessShareSheet
      visible
      onClose={jest.fn()}
      state={state}
      stats={{ played: 1, wins: 0, streak: 0, best: 0, last: '', lastWin: '' }}
      shareText="text"
      linkLabel="moviecaveapp.test/daily"
    />,
  );
}

describe('DailyGuessShareSheet backdrop', () => {
  it('uses the blurred opening scene, never the clearer later one', () => {
    renderSheet([
      scene(5, 'data:image/jpeg;base64,CLEARER'),
      scene(1, 'data:image/jpeg;base64,BLURRED'),
    ]);

    expect(screen.getByTestId('daily-guess-share-backdrop').props.source).toEqual({
      uri: 'data:image/jpeg;base64,BLURRED',
    });
  });

  it.each([null, 'https://example.test/original.jpg'])(
    'keeps the plain card when the scene is %s',
    (imageDataUri) => {
      renderSheet([scene(1, imageDataUri)]);

      expect(screen.queryByTestId('daily-guess-share-backdrop')).toBeNull();
    },
  );
});
