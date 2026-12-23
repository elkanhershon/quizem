// Shared settings cards, used on both the Statistics page and the Settings
// page (backup & restore intentionally appears in both places).

import { useEffect, useState, type CSSProperties } from 'react';
import { exportBackup, importBackup } from '../lib/storage';
import { isMuted, setMuted } from '../lib/sounds';
import { fetchSettings, getSeasonalOverride, setSeasonalOverride } from '../lib/settings';
import { loadSyncConfig, saveSyncConfig, syncNow, type SyncConfig } from '../lib/sync';
import { todayKey } from '../lib/dates';

const cardTitle: CSSProperties = {
  fontFamily: 'var(--font-display)',
  fontSize: 20,
  margin: '0 0 6px',
  color: 'var(--ink)',
};

export function SoundCard() {
  const [soundOn, setSoundOn] = useState(() => !isMuted());
  return (
    <div className="card" style={{ marginTop: 8 }}>
      <h3 style={cardTitle}>Sound</h3>
      <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14.5, cursor: 'pointer' }}>
        <input
          type="checkbox"
          checked={soundOn}
          onChange={(e) => { setSoundOn(e.target.checked); setMuted(!e.target.checked); }}
        />
        Sound effects (meows, purrs and jingles)
      </label>
    </div>
  );
}

export function HolidayCard() {
  const [holidayOn, setHolidayOn] = useState(() => getSeasonalOverride() ?? false);

  // Reflect the published default until this device has its own override.
  useEffect(() => {
    if (getSeasonalOverride() === null) {
      fetchSettings().then((s) => setHolidayOn(!!s.seasonal));
    }
  }, []);

  return (
    <div className="card" style={{ marginTop: 8 }}>
      <h3 style={cardTitle}>Holiday mode</h3>
      <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14.5, cursor: 'pointer' }}>
        <input
          type="checkbox"
          checked={holidayOn}
          onChange={(e) => { setHolidayOn(e.target.checked); setSeasonalOverride(e.target.checked); }}
        />
        Seasonal cat (Santa hat + festive quotes + snow)
      </label>
      <p style={{ fontSize: 12.5, color: 'var(--ink-soft)', margin: '6px 0 0' }}>
        Applies to this device only - handy for Christmas, Halloween, birthdays and other occasions.
      </p>
    </div>
  );
}

export function BackupCard({ onRestored }: { onRestored?: () => void }) {
  const [cfg, setCfg] = useState<SyncConfig>(() => loadSyncConfig());
  const [msg, setMsg] = useState<string | null>(null);

  const downloadBackup = () => {
    const blob = new Blob([exportBackup()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `quizem-backup-${todayKey()}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    setMsg('Backup downloaded.');
  };

  const restoreFile = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const r = importBackup(String(reader.result || ''));
      setMsg(r.ok ? 'Backup restored.' : r.error || 'Restore failed.');
      if (r.ok) onRestored?.();
    };
    reader.readAsText(file);
  };

  const doSync = async () => {
    saveSyncConfig(cfg);
    setMsg('Syncing…');
    const result = await syncNow(cfg);
    setMsg(result);
    onRestored?.();
  };

  return (
    <div className="card" style={{ marginTop: 8 }}>
      <h3 style={cardTitle}>Backup &amp; restore</h3>
      <p style={{ fontSize: 13.5, color: 'var(--ink-soft)', margin: '0 0 12px' }}>
        Save your streaks and statistics to a file, or sync them to your own server, and restore them on any device.
      </p>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <button className="btn" onClick={downloadBackup}>Download backup</button>
        <label className="btn ghost" style={{ cursor: 'pointer', display: 'inline-flex', alignItems: 'center' }}>
          Restore from file
          <input
            type="file"
            accept="application/json,.json"
            style={{ display: 'none' }}
            onChange={(e) => { restoreFile(e.target.files?.[0]); e.target.value = ''; }}
          />
        </label>
      </div>
      <details style={{ marginTop: 14 }}>
        <summary style={{ cursor: 'pointer', fontWeight: 600, fontSize: 14, color: 'var(--ink)' }}>
          Sync to your own server (advanced)
        </summary>
        <div style={{ marginTop: 10, display: 'grid', gap: 8 }}>
          <input
            className="text-input"
            placeholder="Server address (web file URL)"
            value={cfg.url}
            onChange={(e) => setCfg({ ...cfg, url: e.target.value })}
          />
          <input
            className="text-input"
            placeholder="Username"
            value={cfg.username}
            onChange={(e) => setCfg({ ...cfg, username: e.target.value })}
          />
          <input
            className="text-input"
            type="password"
            placeholder="Password"
            value={cfg.password}
            onChange={(e) => setCfg({ ...cfg, password: e.target.value })}
          />
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button className="btn secondary" onClick={() => { saveSyncConfig(cfg); setMsg('Sync details saved on this device.'); }}>
              Save details
            </button>
            <button className="btn" onClick={doSync}>Sync now</button>
          </div>
          <p style={{ fontSize: 12, color: 'var(--ink-soft)', margin: 0 }}>
            Your login details stay on this device. The server must allow connections from the app.
          </p>
        </div>
      </details>
      {msg && <p style={{ fontSize: 13.5, fontStyle: 'italic', color: 'var(--burgundy)', margin: '12px 0 0' }}>{msg}</p>}
    </div>
  );
}
