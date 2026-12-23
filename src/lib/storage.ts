// Per-device progress, streaks and in-progress game state (localStorage).

import type { GameId, GameResult } from '../types';

const RESULTS_KEY = 'quizem.results.v1';
const STATE_KEY = 'quizem.state.v1';
const HINTS_KEY = 'quizem.hints.v1';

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

// --- hints: one per game per day, costing a slice of the day's max score ---

function readHints(): Record<string, true> {
  try {
    return JSON.parse(localStorage.getItem(HINTS_KEY) || '{}');
  } catch {
    return {};
  }
}

const hintKey = (game: GameId, dateKey: string) => `${game}.${dateKey}`;

export function hasUsedHint(game: GameId, dateKey: string): boolean {
  return !!readHints()[hintKey(game, dateKey)];
}

export function markHintUsed(game: GameId, dateKey: string) {
  const h = readHints();
  h[hintKey(game, dateKey)] = true;
  localStorage.setItem(HINTS_KEY, JSON.stringify(h));
}

/** Points a hint costs: a tenth of the game's max score, at least 1. */
export function hintPenalty(maxScore: number): number {
  return Math.max(1, Math.round(maxScore * 0.1));
}

export function saveResult(game: GameId, result: GameResult): GameResult {
  const all = readResults();
  if (!all[game]) all[game] = {};
  // A used hint costs points off the stored score, whatever the game.
  const score = hasUsedHint(game, result.dateKey)
    ? Math.max(0, result.score - hintPenalty(result.maxScore))
    : result.score;
  const stored: GameResult = { ...result, score };
  all[game][result.dateKey] = stored;
  writeResults(all);
  return stored;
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

// --- backup & restore: everything above, as one portable JSON document ---

export interface BackupDoc {
  app: 'quizem';
  version: 1;
  exportedAt: number;
  results: ResultMap;
  states: StateMap;
  hints: Record<string, true>;
}

export function exportBackup(): string {
  const doc: BackupDoc = {
    app: 'quizem',
    version: 1,
    exportedAt: Date.now(),
    results: readResults(),
    states: readStates(),
    hints: readHints(),
  };
  return JSON.stringify(doc, null, 2);
}

export function importBackup(json: string): { ok: boolean; error?: string } {
  let doc: any;
  try {
    doc = JSON.parse(json);
  } catch {
    return { ok: false, error: 'That file is not valid JSON.' };
  }
  if (!doc || doc.app !== 'quizem' || doc.version !== 1 || typeof doc.results !== 'object' || doc.results === null) {
    return { ok: false, error: 'That is not a Quiz\u2019Em backup file.' };
  }
  try {
    localStorage.setItem(RESULTS_KEY, JSON.stringify(doc.results));
    localStorage.setItem(STATE_KEY, JSON.stringify(doc.states && typeof doc.states === 'object' ? doc.states : {}));
    localStorage.setItem(HINTS_KEY, JSON.stringify(doc.hints && typeof doc.hints === 'object' ? doc.hints : {}));
    return { ok: true };
  } catch {
    return { ok: false, error: 'Could not write the backup to this device.' };
  }
}
