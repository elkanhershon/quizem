// Optional backup sync to the owner's own server (WebDAV-style file URL).
// Credentials are entered in the app's Statistics page and stay on the device.
// Newest backup wins: if the server holds a newer file it is restored locally,
// otherwise the local backup is uploaded.

import { exportBackup, importBackup } from './storage';

const CONFIG_KEY = 'quizem.sync.v1';

export interface SyncConfig {
  url: string;
  username: string;
  password: string;
}

export function loadSyncConfig(): SyncConfig {
  try {
    const raw = localStorage.getItem(CONFIG_KEY);
    if (raw) {
      const c = JSON.parse(raw);
      return { url: c.url || '', username: c.username || '', password: c.password || '' };
    }
  } catch { /* ignore */ }
  return { url: '', username: '', password: '' };
}

export function saveSyncConfig(cfg: SyncConfig) {
  localStorage.setItem(CONFIG_KEY, JSON.stringify(cfg));
}

function authHeader(cfg: SyncConfig): string {
  return 'Basic ' + btoa(`${cfg.username}:${cfg.password}`);
}

/** Pull-then-push sync. Returns a human-readable status message. */
export async function syncNow(cfg: SyncConfig): Promise<string> {
  if (!cfg.url.trim()) return 'Add a server address first.';
  const headers = { Authorization: authHeader(cfg) };
  try {
    const res = await fetch(cfg.url.trim(), { method: 'GET', headers });
    if (res.ok) {
      const remote = await res.json();
      const local = JSON.parse(exportBackup());
      const remoteTime = typeof remote.exportedAt === 'number' ? remote.exportedAt : 0;
      if (remoteTime > (local.exportedAt || 0)) {
        const r = importBackup(JSON.stringify(remote));
        return r.ok
          ? 'A newer backup was on the server – restored it to this device.'
          : 'The server backup could not be read.';
      }
    }
    const put = await fetch(cfg.url.trim(), {
      method: 'PUT',
      headers: { ...headers, 'Content-Type': 'application/json' },
      body: exportBackup(),
    });
    if (!put.ok) return `The server refused the upload (HTTP ${put.status}).`;
    return 'Backup synced to the server.';
  } catch {
    return 'Could not reach the server. Check the address, or use Download backup instead.';
  }
}
