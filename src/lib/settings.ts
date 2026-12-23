// Site-wide settings published from the Puzzle Builder (content/settings.json
// in the repo), fetched at runtime and cached like puzzle overrides so the
// app keeps working offline.

import { REPO_OWNER, REPO_NAME, REPO_BRANCH } from './content';

const KEY = 'quizem.settings.v1';
const TTL_MS = 5 * 60 * 1000;

export interface SiteSettings {
  seasonal?: boolean;
}

interface CacheEntry { t: number; v: SiteSettings }

export async function fetchSettings(): Promise<SiteSettings> {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const entry = JSON.parse(raw) as CacheEntry;
      if (Date.now() - entry.t < TTL_MS) return entry.v;
    }
    const url = `https://raw.githubusercontent.com/${REPO_OWNER}/${REPO_NAME}/${REPO_BRANCH}/content/settings.json`;
    const res = await fetch(url, { cache: 'no-store' });
    const value: SiteSettings = res.ok ? await res.json() : {};
    localStorage.setItem(KEY, JSON.stringify({ t: Date.now(), v: value }));
    return value;
  } catch {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) return (JSON.parse(raw) as CacheEntry).v;
    } catch { /* ignore */ }
    return {};
  }
}
