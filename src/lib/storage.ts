// Per-device progress, streaks and in-progress game state (localStorage).

import type { GameId, GameResult } from '../types';

const RESULTS_KEY = 'quizem.results.v1';
const STATE_KEY = 'quizem.state.v1';

type ResultMap = Record<GameId, Record<string, GameResult>>;

function readResults(): ResultMap {
  try {
    return JSON.parse(localStorage.getItem(RESULTS_KEY) || '{}');
  } catch {
    return {} as ResultMap;
  }
}

function writeResults(r: ResultMap) {
  localStorage.setItem(RESULTS_KEY, JSON.stringify(r));
}

export function getResult(game: GameId, dateKey: string): GameResult | undefined {
  return readResults()[game]?.[dateKey];
}

export function getResults(game: GameId): Record<string, GameResult> {
  return readResults()[game] || {};
}

export function saveResult(game: GameId, result: GameResult) {
  const all = readResults();
  if (!all[game]) all[game] = {};
  all[game][result.dateKey] = result;
  writeResults(all);
}

/** Consecutive-day streak counting back from the most recent play.
 *  Returns 0 if the most recent play is older than yesterday (streak gone stale). */
export function getStreak(game: GameId): number {
  const results = getResults(game);
  const keys = Object.keys(results).sort().reverse();
  if (keys.length === 0) return 0;
  const toDay = (k: string) => Math.floor(new Date(k + 'T00:00:00Z').getTime() / 86400000);
  const today = toDay(new Date().toISOString().slice(0, 10));
  const latest = toDay(keys[0]);
  if (today - latest > 1) return 0; // streak broken by inactivity
  let streak = 1;
  for (let i = 1; i < keys.length; i++) {
    if (toDay(keys[i - 1]) - toDay(keys[i]) === 1) streak++;
    else break;
  }
  return streak;
}

export function getPlayedCount(game: GameId): number {
  return Object.keys(getResults(game)).length;
}

/** Best score per game across all plays. */
export function getBest(game: GameId): number {
  const results = Object.values(getResults(game));
  return results.reduce((m, r) => Math.max(m, r.score), 0);
}

// --- in-progress state (crossword entries, wall guesses, etc.) ---

type StateMap = Record<string, unknown>;

function readStates(): StateMap {
  try {
    return JSON.parse(localStorage.getItem(STATE_KEY) || '{}');
  } catch {
    return {};
  }
}

export function loadState<T>(key: string): T | undefined {
  const s = readStates();
  return s[key] as T | undefined;
}

export function saveState(key: string, value: unknown) {
  const s = readStates();
  s[key] = value;
  localStorage.setItem(STATE_KEY, JSON.stringify(s));
}

export function clearState(key: string) {
  const s = readStates();
  delete s[key];
  localStorage.setItem(STATE_KEY, JSON.stringify(s));
}
