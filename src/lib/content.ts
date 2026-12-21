// Content loading: bundled banks + optional per-day overrides committed via the builder.
// Overrides live at content/daily/<gameId>/<dateKey>.json in the repo and are fetched
// from raw.githubusercontent.com at runtime, cached in localStorage.

import type { GameId } from '../types';
import { todayKey } from './dates';

export const REPO_OWNER = 'elkanhershon';
export const REPO_NAME = 'quizem';
export const REPO_BRANCH = 'main';

const OVERRIDE_CACHE_PREFIX = 'quizem.override.';
const OVERRIDE_INDEX_KEY = 'quizem.override.index';

export async function fetchOverride<T>(game: GameId, dateKey: string): Promise<T | null> {
  const cacheKey = OVERRIDE_CACHE_PREFIX + game + '.' + dateKey;
  try {
    const cached = localStorage.getItem(cacheKey);
    if (cached) return JSON.parse(cached) as T;
    const url = `https://raw.githubusercontent.com/${REPO_OWNER}/${REPO_NAME}/${REPO_BRANCH}/content/daily/${game}/${dateKey}.json`;
    const res = await fetch(url, { cache: 'no-store' });
    if (res.status === 404) {
      localStorage.setItem(cacheKey, JSON.stringify(null));
      return null;
    }
    if (!res.ok) return null;
    const data = (await res.json()) as T;
    localStorage.setItem(cacheKey, JSON.stringify(data));
    return data;
  } catch {
    try {
      const cached = localStorage.getItem(cacheKey);
      return cached ? (JSON.parse(cached) as T) : null;
    } catch {
      return null;
    }
  }
}

/** True if an override for this game/date was published previously (avoids re-fetch spam). */
export function hasKnownOverride(game: GameId, dateKey: string): boolean {
  try {
    const idx: Record<string, boolean> = JSON.parse(localStorage.getItem(OVERRIDE_INDEX_KEY) || '{}');
    return !!idx[`${game}.${dateKey}`];
  } catch {
    return false;
  }
}

export function markOverrideKnown(game: GameId, dateKey: string) {
  try {
    const idx: Record<string, boolean> = JSON.parse(localStorage.getItem(OVERRIDE_INDEX_KEY) || '{}');
    idx[`${game}.${dateKey}`] = true;
    localStorage.setItem(OVERRIDE_INDEX_KEY, JSON.stringify(idx));
  } catch { /* ignore */ }
}

export function clearOverrideCache() {
  try {
    Object.keys(localStorage)
      .filter((k) => k.startsWith(OVERRIDE_CACHE_PREFIX))
      .forEach((k) => localStorage.removeItem(k));
  } catch { /* ignore */ }
}

/** Pre-warm today's override for a game (called by games that support overrides). */
export function useOverride<T>(game: GameId, dateKey: string): Promise<T | null> {
  return fetchOverride<T>(game, dateKey || todayKey());
}
