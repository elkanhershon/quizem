// Quiz'Em shared types

export type GameId =
  | 'speedem' | 'connectem' | 'mapem'
  | 'castem' | 'chartem' | 'filmem' | 'verseem' | 'nameem' | 'religem';

export interface GameResult {
  dateKey: string;
  score: number;
  maxScore: number;
  completedAt: number;
  won?: boolean;
  review?: ReviewDoc;
}

// ---- archive review payloads (saved with each result) ----

export interface ReviewItem {
  q: string; // the question or prompt
  answer: string; // the correct answer
  given?: string | null; // what the player answered, if anything
  correct?: boolean;
}

export type ReviewDoc =
  | { kind: 'questions'; items: ReviewItem[] }
  | { kind: 'wall'; groups: { theme: string; words: string[] }[]; solvedByPlayer: number }
  | {
      kind: 'matrix';
      rows: string[];
      cols: string[];
      cells: { title: string; given: string; status: 'solved' | 'miss' }[][];
    }
  | { kind: 'country'; country: string; clues: string[]; given: string[] }
  | { kind: 'cast'; items: { film: string; year: number; cast: string[]; named?: string }[] }
  | {
      kind: 'verse';
      items: { passage: string; answer: string; poet: string; work?: string; lineGiven?: string; poetGiven?: string }[];
    }
  | {
      kind: 'pointless';
      rounds: {
        category: string;
        prompt?: string;
        board: { answer: string; points: number }[];
        given: { answer: string; points: number; incorrect?: boolean }[];
      }[];
    };

export interface GameMeta {
  id: GameId;
  name: string;
  tagline: string;
  color: string;
  schedule: 'daily' | 'weekly';
  maxScore: number;
  byline: string;
  instructions: string;
}

// ---- content shapes ----

export interface ChoiceQuestion {
  q: string;
  choices: string[];
  answerIndex: number;
  note?: string;
}

export interface FreeQuestion {
  q: string;
  answer: string;
  accept?: string[];
  note?: string;
}

export interface SpeedPuzzle { questions: ChoiceQuestion[] }
export interface ReligPuzzle { questions: FreeQuestion[] }
export interface ChartPuzzle { questions: (ChoiceQuestion | FreeQuestion)[] }

export interface MapPuzzle {
  country: string;
  clues: string[]; // 5, weakest → strongest
}

export interface VersePuzzle {
  passages: {
    passage: string;       // contains "____" for the blank
    answer: string;
    accept?: string[];
    poet: string;
    poetAccept?: string[];
    work?: string;
  }[];
}

export interface ConnectGroup { theme: string; words: string[] }
export interface ConnectPuzzle { groups: ConnectGroup[] }

export interface CrosswordEntry {
  num: number;
  row: number;
  col: number;
  dir: 'across' | 'down';
  answer: string;
  clue: string;
}
export interface CrosswordPuzzle {
  size: number;
  entries: CrosswordEntry[];
  // grid derived from entries
}

export interface CastFilm { title: string; year: number; cast: string[] }
export interface CastPuzzle { films: CastFilm[] }

export interface FilmMatrixPuzzle {
  rows: { label: string }[];
  cols: { label: string }[];
  answers: string[][][]; // [row][col] -> accepted titles (first is canonical)
}

export type PointlessRound =
  | { kind: 'list'; category: string; prompt: string; answers: { answer: string; points: number }[] }
  | { kind: 'grid'; category: string; prompts: string[]; answers: { answer: string; points: number }[] }; // prompts[i] pairs with answers[i]
export interface PointlessPuzzle { rounds: PointlessRound[] }
