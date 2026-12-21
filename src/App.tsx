import { useMemo, useState } from 'react';
import { GAMES, GAME_COMPONENTS } from './games/registry';
import type { GameId } from './types';
import { Masthead, StatChips } from './components/Chrome';
import { GameIcon } from './components/Icons';
import { getResult, getResults, getStreak, getPlayedCount, getBest } from './lib/storage';
import { formatDate, todayKey } from './lib/dates';

type View = { page: 'home' } | { page: 'game'; id: GameId; dateKey: string } | { page: 'archive'; id: GameId } | { page: 'stats' };

export function App() {
  const [view, setView] = useState<View>({ page: 'home' });
  const [tick, setTick] = useState(0);
  const today = todayKey();
  const refresh = () => setTick((t) => t + 1);

  if (view.page === 'home') {
    return (
      <Home today={today}
        onOpen={(id) => setView({ page: 'game', id, dateKey: today })}
        onArchive={(id) => setView({ page: 'archive', id })}
        onStats={() => setView({ page: 'stats' })}
        tick={tick} />
    );
  }

  if (view.page === 'archive') return <Archive id={view.id} onBack={() => setView({ page: 'home' })} />;
  if (view.page === 'stats') return <Stats onBack={() => setView({ page: 'home' })} />;

  const meta = GAMES.find((g) => g.id === view.id)!;
  const Comp = GAME_COMPONENTS[view.id];
  const result = getResult(view.id, view.dateKey) ?? null;

  return (
    <>
      <Masthead showBack onBack={() => setView({ page: 'home' })} />
      <Comp key={view.id + view.dateKey + tick} meta={meta} dateKey={view.dateKey} result={result} onFinish={refresh} />
      <p className="footer-note">
        <a href="#" style={{ color: 'var(--burgundy)' }} onClick={(e) => { e.preventDefault(); setView({ page: 'archive', id: view.id }); }}>
          View the archive
        </a>
      </p>
    </>
  );
}

function TileStatus({ id, schedule, maxScore, today }: { id: GameId; schedule: string; maxScore: number; today: string }) {
  const r = getResult(id, schedule === 'weekly' ? today : today);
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
  const weekly = useMemo(() => GAMES.filter((g) => g.schedule === 'weekly'), []);

  const tile = (g: (typeof GAMES)[number]) => (
    <div key={g.id + tick}>
      <button className="tile" style={{ ['--tile-color' as any]: g.color }} onClick={() => onOpen(g.id)}>
        <div className="tile-icon"><GameIcon id={g.id} /></div>
        <h3>{g.name}</h3>
        <p>{g.tagline}</p>
        <TileStatus id={g.id} schedule={g.schedule} maxScore={g.maxScore} today={today} />
      </button>
      <a href="#" className="archive-link" style={{ fontSize: 12, color: 'var(--ink-soft)', display: 'inline-block', marginTop: 4 }}
        onClick={(e) => { e.preventDefault(); onArchive(g.id); }}>
        Archive →
      </a>
    </div>
  );

  return (
    <>
      <Masthead dateLine={formatDate(today)} />
      <div className="home">
        <p className="section-label">Today’s Puzzles</p>
        <div className="tile-grid">{dailies.map(tile)}</div>
        <p className="section-label">This Week</p>
        <div className="tile-grid">{weekly.map(tile)}</div>
        <p className="section-label">More</p>
        <button className="tile" style={{ ['--tile-color' as any]: 'var(--gold)' }} onClick={onStats}>
          <h3>Your Statistics</h3>
          <p>Streaks, bests and games played across every puzzle.</p>
        </button>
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
        <h2 className="game-title" style={{ color: meta.color }}>{meta.name} — Archive</h2>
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
      </div>
    </>
  );
}

function Stats({ onBack }: { onBack: () => void }) {
  return (
    <>
      <Masthead showBack onBack={onBack} />
      <div className="game">
        <h2 className="game-title">Your Statistics</h2>
        <hr className="game-rule" />
        {GAMES.map((g) => (
          <div key={g.id} style={{ marginBottom: 18 }}>
            <h3 style={{ fontFamily: 'var(--serif-display)', color: g.color, margin: '0 0 4px' }}>{g.name}</h3>
            <StatChips chips={[
              { num: getStreak(g.id), lbl: 'Streak' },
              { num: getPlayedCount(g.id), lbl: 'Played' },
              { num: getBest(g.id), lbl: `Best / ${g.maxScore}` }
            ]} />
          </div>
        ))}
      </div>
    </>
  );
}
