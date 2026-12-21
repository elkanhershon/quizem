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
  {
    id: 'speedem', name: "Speed'Em", tagline: 'Test your general knowledge.', color: '#d9482b', schedule: 'daily', maxScore: 10,
    byline: 'Ten general-knowledge questions against a ten-second clock.',
    instructions: 'Ten questions. Ten seconds each. Go!'
  },
  {
    id: 'connectem', name: "Connect'Em", tagline: 'Find the four connections.', color: '#d99a2b', schedule: 'daily', maxScore: 100,
    byline: 'Sixteen words, four secret connections. Four guesses allowed.',
    instructions: 'You have sixteen items. You must sort them into four groups of four. You have four chances to get it wrong.'
  },
  {
    id: 'mapem', name: "Map'Em", tagline: 'Five clues, one country.', color: '#2e9e6b', schedule: 'daily', maxScore: 100,
    byline: 'Five facts, from the faint to the giveaway. The earlier you guess, the more you score.',
    instructions: 'Guess the country in five clues. You get more points based on how many clues it takes you to guess.'
  },
  {
    id: 'castem', name: "Cast'Em", tagline: 'Name the actor from the film.', color: '#7c5cd6', schedule: 'daily', maxScore: 1000,
    byline: 'Five films. Name one actor from each – 200 points if you are quick, 100 minimum. The clock never stops.',
    instructions: 'Name any actor from a film. You get ten seconds to maximise your points. Otherwise, try to think for your guess!'
  },
  {
    id: 'chartem', name: "Chart'Em", tagline: 'Daily questions about music.', color: '#d63d8f', schedule: 'daily', maxScore: 10,
    byline: 'Popmaster energy, from the Sixties to this month’s releases.',
    instructions: 'Ten questions on music trivia for you – how many can you get?'
  },
  {
    id: 'filmem', name: "Film'Em", tagline: 'Logic meets film knowledge.', color: '#2f7fd6', schedule: 'daily', maxScore: 9,
    byline: 'A three-by-three grid of clues. Name the film where the row meets the column.',
    instructions: 'For each square, insert a movie that satisfies both conditions on the x and y axes. You have three chances to get a grid wrong.'
  },
  {
    id: 'verseem', name: "Verse'Em", tagline: 'Lines from music or poetry.', color: '#0f9e8e', schedule: 'daily', maxScore: 10,
    byline: 'Song lyrics and poems, five missing words – plus a bonus point for naming the artist or poet.',
    instructions: 'A song lyric or poem line – all you need to do is complete the line. Bonus points if you can name the artist or poet.'
  },
  {
    id: 'nameem', name: "Name'Em", tagline: 'Get the obscurest answer.', color: '#a02c4e', schedule: 'daily', maxScore: 100,
    byline: 'Five rounds of Pointless-style scoring: the more obscure the answer, the fewer points.',
    instructions: 'Guess obscure answers for categories. The nicher you can go, the more you will score.'
  },
  {
    id: 'religem', name: "Relig'Em", tagline: 'Improve your religion trivia.', color: '#b8860b', schedule: 'daily', maxScore: 5,
    byline: 'From Genesis to Guru Granth Sahib, Olympus to the Eightfold Path.',
    instructions: 'Five questions to do with religion. Simply provide the answer.'
  }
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
