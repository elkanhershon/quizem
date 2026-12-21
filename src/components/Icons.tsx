import type { GameId } from '../types';
import { USER_ICONS } from '../icons/userIcons';

// Hand-drawn icons supplied by the site owner (see scripts/process-user-icons.mjs).
// Embedded as base64 data URIs because the GitHub push tool is text-only.

export function GameIcon({ id, size = 30 }: { id: GameId; size?: number }) {
  return (
    <img
      src={USER_ICONS[id]}
      alt=""
      width={size}
      height={size}
      draggable={false}
      style={{ display: 'block', width: size, height: size, objectFit: 'contain' }}
    />
  );
}
