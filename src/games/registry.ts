import type { ComponentType } from 'react';
import type { GameId, GameMeta } from '../types';
import { SpeedEm } from './SpeedEm';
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
  { id: 'speedem', name: "Speed'Em", tagline: 'Ten questions. Ten seconds each. Go.', color: '#d9482b', schedule: 'daily', maxScore: 10, byline: 'Ten general-knowledge questions against a ten-second clock.' },
  { id: 'connectem', name: "Connect'Em", tagline: 'Find the four hidden groups.', color: '#d99a2b', schedule: 'daily', maxScore: 100, byline: 'Sixteen words, four secret connections. Four guesses allowed.' },
  { id: 'mapem', name: "Map'Em", tagline: 'Five clues, one country.', color: '#2e9e6b', schedule: 'daily', maxScore: 100, byline: 'Five facts, from the faint to the giveaway. The earlier you guess, the more you score.' },
  { id: 'castem', name: "Cast'Em", tagline: 'Name one actor from the film.', color: '#7c5cd6', schedule: 'daily', maxScore: 1000, byline: 'Five films. Name one actor from each – 200 points if you are quick, 100 minimum. The clock never stops.' },
  { id: 'chartem', name: "Chart'Em", tagline: 'The music quiz.', color: '#d63d8f', schedule: 'daily', maxScore: 10, byline: 'Popmaster energy, from the Sixties to this month’s releases.' },
  { id: 'filmem', name: "Film'Em", tagline: 'The movie matrix.', color: '#2f7fd6', schedule: 'daily', maxScore: 9, byline: 'A three-by-three grid of clues. Name the film where the row meets the column.' },
  { id: 'verseem', name: "Verse'Em", tagline: 'Complete the line.', color: '#0f9e8e', schedule: 'daily', maxScore: 10, byline: 'Five passages, five missing words – plus a bonus point for naming the poet.' },
  { id: 'nameem', name: "Name'Em", tagline: 'Go niche, score low.', color: '#a02c4e', schedule: 'daily', maxScore: 100, byline: 'Five rounds of Pointless-style scoring: the more obscure the answer, the fewer points.' },
  { id: 'religem', name: "Relig'Em", tagline: 'Five questions on faith.', color: '#b8860b', schedule: 'daily', maxScore: 5, byline: 'From Genesis to Guru Granth Sahib, Olympus to the Eightfold Path.' }
];

export const GAME_COMPONENTS: Record<GameId, ComponentType<GameProps>> = {
  speedem: SpeedEm,
  connectem: ConnectEm,
  mapem: MapEm,
  castem: CastEm,
  chartem: ChartEm,
  filmem: FilmEm,
  verseem: VerseEm,
  nameem: NameEm,
  religem: ReligEm
};
