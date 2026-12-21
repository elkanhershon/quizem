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
}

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
  answers: string[][]; // [row][col] accepted titles (first is canonical)
}

export type PointlessRound =
  | { kind: 'list'; category: string; prompt: string; answers: { answer: string; points: number }[] }
  | { kind: 'grid'; category: string; prompts: string[]; answers: { answer: string; points: number }[] }; // prompts[i] pairs with answers[i]
export interface PointlessPuzzle { rounds: PointlessRound[] }
