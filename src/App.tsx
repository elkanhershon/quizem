import { useEffect, useMemo, useState } from 'react';
import { GAMES, GAME_COMPONENTS } from './games/registry';
import type { GameId } from './types';
import { Masthead, StatChips } from './components/Chrome';
import { GameIcon } from './components/Icons';
import { Cat } from './components/Cats';
import { getResult, getResults, getStreak, getPlayedCount, getBest, exportBackup, importBackup } from './lib/storage';
import { prewarmOverrides } from './lib/content';
import { loadSyncConfig, saveSyncConfig, syncNow, type SyncConfig } from './lib/sync';
import { isMuted, playJingle, setMuted } from './lib/sounds';
import { fetchSettings, getSeasonalOverride, setSeasonalOverride } from './lib/settings';
import { formatDate, todayKey } from './lib/dates';

type View =
  | { page: 'home' }
  | { page: 'preview'; id: GameId }
  | { page: 'game'; id: GameId; dateKey: string }
  | { page: 'archive'; id: GameId }
  | { page: 'stats' };

export function App() {
  const [view, setView] = useState<View>({ page: 'home' });
  const [tick, setTick] = useState(0);
  const today = todayKey();
  const refresh = () => {
    setTick((t) => t + 1);
    // All nine dailies done? Celebrate once per day with a jingle.
    const allDone = GAMES.filter((g) => g.schedule === 'daily').every((g) => getResult(g.id, today));
    if (allDone) {
      try {
        const key = 'quizem.jingle.' + today;
        if (!localStorage.getItem(key)) {
          localStorage.setItem(key, '1');
          playJingle();
        }
      } catch { /* ignore */ }
    }
  };

  // Cache today's puzzles on the device so the app works with no connection.
  useEffect(() => {
    prewarmOverrides(GAMES.map((g) => g.id), todayKey());
  }, []);

  if (view.page === 'home') {
    return (
      <Home today={today}
        onOpen={(id) => setView({ page: 'preview', id })}
        onArchive={(id) => setView({ page: 'archive', id })}
        onStats={() => setView({ page: 'stats' })}
        tick={tick} />
    );
  }

  if (view.page === 'preview') {
    return (
      <Preview id={view.id} today={today}
        onBack={() => setView({ page: 'home' })}
        onPlay={() => setView({ page: 'game', id: view.id, dateKey: today })}
        onArchive={() => setView({ page: 'archive', id: view.id })} />
    );
  }

  if (view.page === 'archive') return <Archive id={view.id} onBack={() => setView({ page: 'home' })} />;
  if (view.page === 'stats') return <Stats onBack={() => setView({ page: 'home' })} />;

  const meta = GAMES.find((g) => g.id === view.id)!;
  const Comp = GAME_COMPONENTS[view.id];
  const result = getResult(view.id, view.dateKey) ?? null;

  return (
    <>
      <Masthead showBack onBack={() => setView({ page: 'preview', id: view.id })} />
      <Comp key={view.id + view.dateKey + tick} meta={meta} dateKey={view.dateKey} result={result} onFinish={refresh} />
      <p className="footer-note">
        <a href="#" onClick={(e) => { e.preventDefault(); setView({ page: 'archive', id: view.id }); }}>
          View the archive
        </a>
      </p>
    </>
  );
}

function TileStatus({ id, maxScore, today }: { id: GameId; maxScore: number; today: string }) {
  const r = getResult(id, today);
  const streak = getStreak(id);
  const played = getPlayedCount(id);
  if (r) return <div className="tile-status done">Played ✓ {r.score}/{maxScore}</div>;
  if (played > 0) return <div className="tile-status">Streak {streak} · {played} played</div>;
  return <div className="tile-status">New · Play now</div>;
}

function Home({ today, onOpen, onArchive, onStats, tick }: {
  today: string; onOpen: (id: GameId) => void; onArchive: (id: GameId) => void; onStats: () => void; tick: number;
}) {
  const dailies = useMemo(() => GAMES.filter((g) => g.schedule === 'daily'), []);

  const tile = (g: (typeof GAMES)[number]) => (
    <div key={g.id + tick}>
      <button className="tile" style={{ ['--tile-color' as any]: g.color }} onClick={() => onOpen(g.id)}>
        <div className="tile-icon"><GameIcon id={g.id} /></div>
        <h3>{g.name}</h3>
        <p>{g.tagline}</p>
        <TileStatus id={g.id} maxScore={g.maxScore} today={today} />
      </button>
      <a href="#" className="archive-link"
        onClick={(e) => { e.preventDefault(); onArchive(g.id); }}>
        Archive →
      </a>
    </div>
  );

  return (
    <>
      <Masthead dateLine={formatDate(today)} />
      <div className="home">
        <p className="section-label">Today’s Puzzles <Cat pose="strut" size={20} anim="strut" /></p>
        <div className="tile-grid">{dailies.map(tile)}</div>
        <div className="home-cat-row"><Cat pose="loaf" size={120} anim="bob" /></div>
        <p className="section-label">More</p>
        <button className="tile" style={{ ['--tile-color' as any]: 'var(--gold)' }} onClick={onStats}>
          <h3>Your Statistics</h3>
          <p>Streaks, bests and games played across every puzzle.</p>
          <Cat pose="stretch" size={110} anim="stretch" className="tile-cat" />
        </button>
      </div>
    </>
  );
}

function Preview({ id, today, onBack, onPlay, onArchive }: {
  id: GameId; today: string; onBack: () => void; onPlay: () => void; onArchive: () => void;
}) {
  const meta = GAMES.find((g) => g.id === id)!;
  const result = getResult(id, today);
  const streak = getStreak(id);
  return (
    <>
      <Masthead showBack onBack={onBack} />
      <div className="game">
        <div className="preview-card" style={{ ['--tile-color' as any]: meta.color } as any}>
          <Cat pose="face" size={72} anim="peek" className="preview-cat" />
          <div className="preview-icon"><GameIcon id={id} size={40} /></div>
          <h2 className="game-title">{meta.name}</h2>
          <p className="preview-title">{meta.tagline}</p>
          <hr className="game-rule" />
          <p className="preview-instructions">{meta.instructions}</p>
          {result && (
            <p className="preview-played">
              Already played today: <b>{result.score} / {meta.maxScore}</b>
              {streak > 1 && <> · {streak}-day streak</>}
            </p>
          )}
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginTop: 22, flexWrap: 'wrap' }}>
            <button className="btn" onClick={onPlay}>{result ? 'View today’s result' : 'Play now'}</button>
            <button className="btn ghost" onClick={onArchive}>Archive</button>
          </div>
        </div>
      </div>
    </>
  );
}

function Archive({ id, onBack }: { id: GameId; onBack: () => void }) {
  const meta = GAMES.find((g) => g.id === id)!;
  const results = getResults(id);
  const keys = Object.keys(results).sort().reverse();
  return (
    <>
      <Masthead showBack onBack={onBack} />
      <div className="game">
        <h2 className="game-title">{meta.name} – Archive</h2>
        <hr className="game-rule" />
        {keys.length === 0 && <p style={{ fontStyle: 'italic', color: 'var(--ink-soft)' }}>No plays yet. The archive fills as you go.</p>}
        <div className="archive-list">
          {keys.map((k) => (
            <div className="archive-row" key={k}>
              <span>{/^-W\w|^.{4}-W\d{2}$/.test(k) ? `Week ${k.split('-W')[1]}, ${k.split('-W')[0]}` : formatDate(k)}</span>
              <span className="score">{results[k].score} / {results[k].maxScore}</span>
            </div>
          ))}
        </div>
        <div className="page-cat"><Cat pose="sitSide" size={90} anim="sway" /></div>
      </div>
    </>
  );
}

function Stats({ onBack }: { onBack: () => void }) {
  const [tick, setTick] = useState(0);
  const [cfg, setCfg] = useState<SyncConfig>(() => loadSyncConfig());
  const [msg, setMsg] = useState<string | null>(null);
  const [soundOn, setSoundOn] = useState(() => !isMuted());
  const [holidayOn, setHolidayOn] = useState(() => getSeasonalOverride() ?? false);

  // Reflect the published default until this device has its own override.
  useEffect(() => {
    if (getSeasonalOverride() === null) {
      fetchSettings().then((s) => setHolidayOn(!!s.seasonal));
    }
  }, []);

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
      if (r.ok) setTick((t) => t + 1);
    };
    reader.readAsText(file);
  };

  const doSync = async () => {
    saveSyncConfig(cfg);
    setMsg('Syncing…');
    const result = await syncNow(cfg);
    setMsg(result);
    setTick((t) => t + 1);
  };

  return (
    <>
      <Masthead showBack onBack={onBack} />
      <div className="game" key={tick}>
        <h2 className="game-title">Your Statistics</h2>
        <hr className="game-rule" />
        {GAMES.map((g) => (
          <div key={g.id} style={{ marginBottom: 18 }}>
            <h3 style={{ fontFamily: 'var(--font-display)', color: 'var(--ink)', margin: '0 0 4px' }}>{g.name}</h3>
            <StatChips chips={[
              { num: getStreak(g.id), lbl: 'Streak' },
              { num: getPlayedCount(g.id), lbl: 'Played' },
              { num: getBest(g.id), lbl: `Best / ${g.maxScore}` }
            ]} />
          </div>
        ))}

        <div className="card" style={{ marginTop: 8 }}>
          <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 20, margin: '0 0 6px', color: 'var(--ink)' }}>Sound</h3>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14.5, cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={soundOn}
              onChange={(e) => { setSoundOn(e.target.checked); setMuted(!e.target.checked); }}
            />
            Sound effects (meows, purrs and jingles)
          </label>
        </div>

        <div className="card" style={{ marginTop: 8 }}>
          <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 20, margin: '0 0 6px', color: 'var(--ink)' }}>Holiday mode</h3>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14.5, cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={holidayOn}
              onChange={(e) => { setHolidayOn(e.target.checked); setSeasonalOverride(e.target.checked); }}
            />
            Seasonal cat (Santa hat + festive quotes)
          </label>
          <p style={{ fontSize: 12.5, color: 'var(--ink-soft)', margin: '6px 0 0' }}>
            Applies to this device only - handy for Christmas, Halloween, birthdays and other occasions.
          </p>
        </div>

        <div className="card" style={{ marginTop: 8 }}>
          <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 20, margin: '0 0 6px', color: 'var(--ink)' }}>Backup &amp; restore</h3>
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

        <div className="page-cat"><Cat pose="tailUp" size={110} anim="bob" /></div>
      </div>
    </>
  );
}
