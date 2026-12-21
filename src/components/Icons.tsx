import type { GameId } from '../types';

// Pencil-drawn icons from OpenMoji (black variant), CC BY-SA 4.0.
// https://openmoji.org – attribution required, see README.
import speedem from '../icons/speedem.svg?raw';
import connectem from '../icons/connectem.svg?raw';
import mapem from '../icons/mapem.svg?raw';
import castem from '../icons/castem.svg?raw';
import chartem from '../icons/chartem.svg?raw';
import filmem from '../icons/filmem.svg?raw';
import verseem from '../icons/verseem.svg?raw';
import nameem from '../icons/nameem.svg?raw';
import religem from '../icons/religem.svg?raw';

const ICONS: Record<GameId, string> = {
  speedem, connectem, mapem, castem, chartem, filmem, verseem, nameem, religem
};

export function GameIcon({ id, size = 26 }: { id: GameId; size?: number }) {
  return (
    <span
      style={{ display: 'inline-flex', width: size, height: size, color: 'inherit' }}
      dangerouslySetInnerHTML={{ __html: ICONS[id] }}
    />
  );
}
