// Content loading: bundled banks + optional per-day overrides committed via the builder.
// Overrides live at content/daily/<gameId>/<dateKey>.json in the repo and are fetched
// from raw.githubusercontent.com at runtime, cached in localStorage with a short TTL
// so newly published puzzles propagate quickly.

import type { GameId } from '../types';
import { todayKey } from './dates';

export const REPO_OWNER = 'elkanhershon';
export const REPO_NAME = 'quizem';
export const REPO_BRANCH = 'main';

// v2 prefix invalidates caches written by older app versions
const OVERRIDE_CACHE_PREFIX = 'quizem.override.v2.';
const TTL_MS = 5 * 60 * 1000; // revalidate every 5 minutes

interface CacheEntry { t: number; v: unknown }

export async function fetchOverride<T>(game: GameId, dateKey: string): Promise<T | null> {
  const cacheKey = OVERRIDE_CACHE_PREFIX + game + '.' + dateKey;
  try {
    const raw = localStorage.getItem(cacheKey);
    if (raw) {
      const entry = JSON.parse(raw) as CacheEntry;
      if (Date.now() - entry.t < TTL_MS) return entry.v as T | null;
    }
    const url = `https://raw.githubusercontent.com/${REPO_OWNER}/${REPO_NAME}/${REPO_BRANCH}/content/daily/${game}/${dateKey}.json`;
    const res = await fetch(url, { cache: 'no-store' });
    const value = res.ok ? await res.json() : null;
    localStorage.setItem(cacheKey, JSON.stringify({ t: Date.now(), v: value }));
    return value as T | null;
  } catch {
    try {
      const raw = localStorage.getItem(cacheKey);
      if (raw) {
        const entry = JSON.parse(raw) as CacheEntry;
        return entry.v as T | null;
      }
    } catch { /* ignore */ }
    return null;
  }
}

export function clearOverrideCache() {
  try {
    Object.keys(localStorage)
      .filter((k) => k.startsWith('quizem.override.'))
      .forEach((k) => localStorage.removeItem(k));
  } catch { /* ignore */ }
}

/** Pre-warm today's override for a game (called by games that support overrides). */
export function useOverride<T>(game: GameId, dateKey: string): Promise<T | null> {
  return fetchOverride<T>(game, dateKey || todayKey());
}

/** Fetch today's overrides for every game in the background so they are
 *  cached on the device and the app keeps working with no connection. */
export function prewarmOverrides(games: GameId[], dateKey: string) {
  for (const g of games) {
    fetchOverride(g, dateKey).catch(() => { /* offline: cache fallback already handles it */ });
  }
}
