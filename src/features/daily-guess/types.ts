export type DailyGuessStatus = 'inProgress' | 'won' | 'lost';

export type DailyGuessEntryResult = 'wrong' | 'skipped' | 'correct';

export interface DailyGuessEntry {
  result: DailyGuessEntryResult;
  movieId: string | null;
  title: string | null;
  year: number | null;
}

export type DailyGuessClueKind = 'scene' | 'genres' | 'facts' | 'cast' | 'plot';

export interface DailyGuessClue {
  stage: number;
  kind: DailyGuessClueKind;
  imageDataUri: string | null;
  values: string[] | null;
  number: number | null;
  countryCode: string | null;
  languageCode: string | null;
  text: string | null;
}

export interface DailyGuessAnswer {
  movieId: string;
  title: string;
  year: number | null;
  posterPath: string | null;
}

/** One player's day. `answer` stays null until the game is over; the server never sends it earlier. */
export interface DailyGuessState {
  date: string;
  number: number;
  maxGuesses: number;
  status: DailyGuessStatus;
  guesses: DailyGuessEntry[];
  clues: DailyGuessClue[];
  answer: DailyGuessAnswer | null;
}

export interface DailyGuessSearchItem {
  movieId: string;
  title: string;
  year: number | null;
}

export interface DailyGuessStats {
  played: number;
  wins: number;
  streak: number;
  best: number;
  /** Date label of the last finished puzzle, so a finished day is counted once. */
  last: string;
  lastWin: string;
}
