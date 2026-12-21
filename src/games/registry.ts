import type { ComponentType } from 'react';
import type { GameId, GameMeta } from '../types';
import { SpeedEm } from './SpeedEm';
import { PressEm } from './PressEm';
import { ConnectEm } from './ConnectEm';
import { MapEm } from './MapEm';
import { VerseEm } from './VerseEm';
import { ChartEm } from './ChartEm';
import { ReligEm } from './ReligEm';
import { CastEm } from './CastEm';
import { FilmEm } from './FilmEm';
import { NameEm } from './NameEm';

export interface GameProps {
  meta: GameMeta;
  dateKey: string;
  onFinish: () => void;
  result: { score: number; maxScore: number } | null;
}

export const GAMES: GameMeta[] = [
  { id: 'speedem', name: "Speed'Em", tagline: 'Ten questions. Ten seconds each. Go.', color: '#b3352f', schedule: 'daily', maxScore: 10, byline: 'Ten general-knowledge questions against a ten-second clock.' },
  { id: 'pressem', name: "Press'Em", tagline: 'The week in news, put to the test.', color: '#2b3a4a', schedule: 'weekly', maxScore: 7, byline: 'Seven questions from the week’s headlines — Glasgow to Washington and in between.' },
  { id: 'connectem', name: "Connect'Em", tagline: 'Find the four hidden groups.', color: '#a06a1b', schedule: 'daily', maxScore: 100, byline: 'Sixteen words, four secret connections. Four guesses allowed.' },
  { id: 'mapem', name: "Map'Em", tagline: 'Five clues, one country.', color: '#2e6b45', schedule: 'daily', maxScore: 100, byline: 'Five facts, from the faint to the giveaway. The earlier you guess, the more you score.' },
  { id: 'castem', name: "Cast'Em", tagline: 'Name the actors in the film.', color: '#5b3a8f', schedule: 'daily', maxScore: 12, byline: 'Three films, sixteen names a round — pick out the true cast and dodge the decoys.' },
  { id: 'chartem', name: "Chart'Em", tagline: 'The music quiz.', color: '#b03a6b', schedule: 'daily', maxScore: 10, byline: 'Popmaster energy, from the Sixties to this month’s releases.' },
  { id: 'filmem', name: "Film'Em", tagline: 'The movie matrix.', color: '#275e9e', schedule: 'daily', maxScore: 9, byline: 'A three-by-three grid of clues. Name the film where the row meets the column.' },
  { id: 'verseem', name: "Verse'Em", tagline: 'Complete the line.', color: '#1f6b60', schedule: 'daily', maxScore: 10, byline: 'Five passages, five missing words — plus a bonus point for naming the poet.' },
  { id: 'nameem', name: "Name'Em", tagline: 'Go niche, score low.', color: '#7a1f3d', schedule: 'daily', maxScore: 100, byline: 'Five rounds of Pointless-style scoring: the more obscure the answer, the fewer points.' },
  { id: 'religem', name: "Relig'Em", tagline: 'Five questions on faith.', color: '#8a6d1f', schedule: 'daily', maxScore: 5, byline: 'From Genesis to Guru Granth Sahib, Olympus to the Eightfold Path.' }
];

export const GAME_COMPONENTS: Record<GameId, ComponentType<GameProps>> = {
  speedem: SpeedEm,
  pressem: PressEm,
  connectem: ConnectEm,
  mapem: MapEm,
  castem: CastEm,
  chartem: ChartEm,
  filmem: FilmEm,
  verseem: VerseEm,
  nameem: NameEm,
  religem: ReligEm
};
