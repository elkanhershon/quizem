// One-click publishing from the Puzzle Builder to GitHub.
// Uses a fine-grained personal access token the owner pastes once
// (scoped to this repo, Contents: read/write). Stored only in this browser.

import { REPO_OWNER, REPO_NAME, REPO_BRANCH } from './content';

const TOKEN_KEY = 'quizem.gh.token';

export function getToken(): string {
  try { return localStorage.getItem(TOKEN_KEY) || ''; } catch { return ''; }
}

export function saveToken(token: string) {
  try {
    if (token.trim()) localStorage.setItem(TOKEN_KEY, token.trim());
    else localStorage.removeItem(TOKEN_KEY);
  } catch { /* ignore */ }
}

export async function publishFile(path: string, content: string, message: string): Promise<{ ok: boolean; url?: string; error?: string }> {
  const token = getToken();
  if (!token) return { ok: false, error: 'No GitHub token saved yet.' };
  const api = `https://api.github.com/repos/${REPO_OWNER}/${REPO_NAME}/contents/${path}`;
  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'Content-Type': 'application/json'
  };
  try {
    // fetch existing file SHA so we can update rather than conflict
    // (no-store: a cached response would carry a stale SHA and fail the PUT)
    let sha: string | undefined;
    const existing = await fetch(`${api}?ref=${REPO_BRANCH}`, { headers, cache: 'no-store' });
    if (existing.ok) {
      const j = await existing.json();
      sha = j.sha;
    }
    const res = await fetch(api, {
      method: 'PUT',
      headers,
      body: JSON.stringify({
        message,
        content: btoa(unescape(encodeURIComponent(content))),
        branch: REPO_BRANCH,
        ...(sha ? { sha } : {})
      })
    });
    if (!res.ok) {
      const j = await res.json().catch(() => ({} as any));
      return { ok: false, error: (j as any).message || `GitHub returned HTTP ${res.status}` };
    }
    const j = await res.json();
    return { ok: true, url: j.content?.html_url };
  } catch (e: any) {
    return { ok: false, error: e?.message || 'Network error' };
  }
}
