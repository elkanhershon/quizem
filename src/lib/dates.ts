// Deterministic helpers: date keys and seeded selection.

export function todayKey(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function weekKey(d = new Date()): string {
  const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dayNum = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((date.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${date.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
}

export function daysSinceEpoch(dateKey: string): number {
  const [y, m, d] = dateKey.split('-').map(Number);
  return Math.floor(Date.UTC(y, m - 1, d) / 86400000);
}

export function formatDate(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-GB', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC'
  });
}

export function addDays(dateKey: string, n: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + n);
  return todayKey(new Date(dt.getTime() + dt.getTimezoneOffset() * 60000));
}

/** Deterministic 32-bit string hash. */
export function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Mulberry32 PRNG. */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Deterministic daily selection: seeded shuffle of the bank, take n. Same for everyone on a given date. */
export function dailyRotation<T>(bank: T[], n: number, dateKey: string): T[] {
  if (bank.length === 0) return [];
  const rand = seededRandom(hashStr('pick:' + dateKey));
  const idx = bank.map((_, i) => i);
  for (let i = idx.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [idx[i], idx[j]] = [idx[j], idx[i]];
  }
  return idx.slice(0, Math.min(n, bank.length)).map((i) => bank[i]);
}

/** Pick one item from a bank for a given key (e.g. one wall per day). */
export function dailyPick<T>(bank: T[], dateKey: string): T {
  return bank[daysSinceEpoch(dateKey) % bank.length];
}

export function shuffle<T>(arr: T[], rand: () => number): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Levenshtein edit distance, for the spell-check fallback in answerMatches. */
function editDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[n];
}

/** Fuzzy answer check for typed answers: case/punctuation/article-insensitive,
 *  substring-tolerant, and now spell-check tolerant too - a near-misspelling
 *  of an accepted answer still counts (e.g. "Captain America the winter
 *  solder" for "Captain America: The Winter Soldier"). The edit-distance
 *  allowance is deliberately tight so genuinely different answers never
 *  slip through. */
export function answerMatches(input: string, answer: string, accept: string[] = []): boolean {
  const norm = (s: string) =>
    s.toLowerCase().replace(/[’'"«»“”]/g, '').replace(/^(the|a|an)\s+/, '').replace(/[^a-z0-9]/g, '').trim();
  const i = norm(input);
  if (!i) return false;
  const targets = [answer, ...accept].map(norm);
  if (targets.some((t) => t === i || (t.length > 4 && i.length > 4 && (t.includes(i) || i.includes(t))))) return true;
  if (i.length < 4) return false;
  return targets.some((t) => {
    if (t.length < 4) return false;
    const maxDist = Math.max(t.length, i.length) <= 12 ? 1 : 2;
    return editDistance(i, t) <= maxDist;
  });
}
