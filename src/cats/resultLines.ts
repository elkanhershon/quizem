// The cat's own verdict lines on result screens, one deck per game,
// so finishing each puzzle feels distinct. Picked at random per view.

import type { GameId } from '../types';

export const RESULT_LINES: Record<GameId, string[]> = {
  speedem: [
    'Fast paws!',
    'Zoomies achieved.',
    'Quick thinking, whiskers twitching.',
    'I could not have run faster myself.',
  ],
  connectem: [
    'Well connected!',
    'Four groups, one clever cat.',
    'You saw what I saw. Mostly.',
    'The wall never stood a chance.',
  ],
  mapem: [
    'Cartographer cat approves.',
    'You found it – I was beginning to worry.',
    'Passport stamped. Treats earned.',
    'Not a single wrong turn. Suspicious.',
  ],
  castem: [
    'Casting director material.',
    'I would watch that film. Twice.',
    'The usher is impressed.',
    'Name dropped, points collected.',
  ],
  chartem: [
    'Purr-fect pitch.',
    'I know every one of those songs.',
    'Top of the charts, bottom of the basket.',
    'Encore! Encore!',
  ],
  filmem: [
    'A full house at the pictures.',
    'The projectionist salutes you.',
    'Nine for nine – take a bow.',
    'Popcorn received. Review pending.',
  ],
  verseem: [
    'The bard bows to you.',
    'Well versed, whiskers and all.',
    'I felt that in my whiskers.',
    'Poetry! My favourite nap accompaniment.',
  ],
  nameem: [
    'Admirably obscure.',
    'Nobody else would have known that.',
    'Mainstream tastes detected. Shame.',
    'A pointless masterpiece, literally.',
  ],
  religem: [
    'Blimey, you know your stuff.',
    'The cat congregation is proud.',
    'Genesis to guru – impressive range.',
    'I shall pray for your streak.',
  ],
};

export function resultLine(game: GameId): string {
  const deck = RESULT_LINES[game];
  return deck[Math.floor(Math.random() * deck.length)];
}
