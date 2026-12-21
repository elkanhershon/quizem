import type { GameId } from '../types';

// Simple editorial line icons, one per game.
const S = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };

export function GameIcon({ id, size = 26 }: { id: GameId; size?: number }) {
  const p = { width: size, height: size, viewBox: '0 0 24 24', ...S };
  switch (id) {
    case 'speedem': return (
      <svg {...p}><path d="M13 2 4.5 13.5H11L9.5 22 19.5 9.5H13L13 2Z" /></svg>);
    case 'pressem': return (
      <svg {...p}><path d="M4 5h13v14a2 2 0 0 0 2 2H6a2 2 0 0 1-2-2V5Z" /><path d="M17 8h3v11a2 2 0 0 1-2 2" /><path d="M7 8.5h7M7 12h7M7 15.5h4" /></svg>);
    case 'connectem': return (
      <svg {...p}><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></svg>);
    case 'mapem': return (
      <svg {...p}><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.7 2.6 4 5.7 4 9s-1.3 6.4-4 9c-2.7-2.6-4-5.7-4-9s1.3-6.4 4-9Z" /></svg>);
    case 'castem': return (
      <svg {...p}><circle cx="9" cy="8" r="3.2" /><path d="M3.5 20c.6-3.4 2.8-5.2 5.5-5.2s4.9 1.8 5.5 5.2" /><circle cx="17" cy="9.5" r="2.4" /><path d="M15.5 14.6c2.9-.3 5 1.4 5.5 4.4" /></svg>);
    case 'chartem': return (
      <svg {...p}><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="3" /><path d="M12 3v6M21 12h-6" /></svg>);
    case 'filmem': return (
      <svg {...p}><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4" /></svg>);
    case 'verseem': return (
      <svg {...p}><path d="M19 4c-6 0-11 3.5-11 9.5 0 3 2 5 4.7 5C17 18.5 19 13 19 4Z" /><path d="M5 20c2-6 6-9 10-11" /></svg>);
    case 'nameem': return (
      <svg {...p}><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5.5" /><circle cx="12" cy="12" r="2" /></svg>);
    case 'religem': return (
      <svg {...p}><path d="M12 3v18M7 7.5h10M8.5 3.5h7" /><path d="M12 21c-2.5-2-4-4.5-4-7 1.5.8 2.6.8 4 0 1.4.8 2.5.8 4 0 0 2.5-1.5 5-4 7Z" /></svg>);
  }
}
