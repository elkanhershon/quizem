import { useEffect, useMemo, useState } from 'react';
import { GAMES, GAME_COMPONENTS } from './games/registry';
import type { GameId } from './types';
import { Masthead, SETTINGS_EVENT, SettingsFooter, StatChips } from './components/Chrome';
import { GameIcon } from './components/Icons';
import { Cat } from './components/Cats';
import { SoundCard, HolidayCard, BackupCard } from './components/SettingsCards';
import { ReviewBody } from './components/ReviewPanel';
import { getResult, getResults, getStreak, getPlayedCount, getBest } from './lib/storage';
import { prewarmOverrides } from './lib/content';
import { playJingle } from './lib/sounds';
import { formatDate, todayKey } from './lib/dates';

type View =
  | { page: 'home' }
  | { page: 'preview'; id: GameId }
  | { page: 'game'; id: GameId; dateKey: string }
  | { page: 'archive'; id: GameId }
  | { page: 'stats' }
  | { page: 'settings' };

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

  // The masthead gear button opens Settings from any page.
  useEffect(() => {
    const open = () => setView({ page: 'settings' });
    window.addEventListener(SETTINGS_EVENT, open);
    return () => window.removeEventListener(SETTINGS_EVENT, open);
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
  if (view.page === 'settings') return <Settings onBack={() => setView({ page: 'home' })} />;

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
      <SettingsFooter />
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
        <SettingsFooter />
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
        <SettingsFooter />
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
        {keys.length > 0 && <p className="review-note">Tap a day to see your answers and the finished puzzle.</p>}
        <div className="archive-list">
          {keys.map((k) => (
            <details className="archive-row archive-details" key={k}>
              <summary>
                <span>{/^-W\w|^.{4}-W\d{2}$/.test(k) ? `Week ${k.split('-W')[1]}, ${k.split('-W')[0]}` : formatDate(k)}</span>
                <span className="score">{results[k].score} / {results[k].maxScore}</span>
              </summary>
              <div className="archive-review-wrap">
                {results[k].review
                  ? <ReviewBody doc={results[k].review} />
                  : <p className="review-empty">No answer review was saved for this day.</p>}
              </div>
            </details>
          ))}
        </div>
        <div className="page-cat"><Cat pose="sitSide" size={90} anim="sway" /></div>
        <SettingsFooter />
      </div>
    </>
  );
}

function Stats({ onBack }: { onBack: () => void }) {
  const [tick, setTick] = useState(0);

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

        <SoundCard />
        <HolidayCard />
        <BackupCard onRestored={() => setTick((t) => t + 1)} />

        <div className="page-cat"><Cat pose="tailUp" size={110} anim="bob" /></div>
        <SettingsFooter />
      </div>
    </>
  );
}

function Settings({ onBack }: { onBack: () => void }) {
  return (
    <>
      <Masthead showBack onBack={onBack} />
      <div className="game">
        <h2 className="game-title">Settings</h2>
        <hr className="game-rule" />
        <p className="game-byline">Sound, holiday mode and backup &amp; restore - also found on the Statistics page.</p>
        <SoundCard />
        <HolidayCard />
        <BackupCard />
        <div className="page-cat"><Cat pose="sitSide" size={90} anim="sway" /></div>
      </div>
    </>
  );
}
