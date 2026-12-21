import { useEffect, useMemo, useState } from 'react';
import type { ConnectPuzzle, GameMeta } from '../types';
import { GameShell, ResultCard } from '../components/Chrome';
import { seededRandom, shuffle, hashStr, daysSinceEpoch } from '../lib/dates';
import { saveResult, saveState, loadState, clearState } from '../lib/storage';
import bank from '../../content/banks/connectem.json';
import { useOverride } from '../lib/content';

type Phase = 'play' | 'done';
const MISTAKES_ALLOWED = 4;

export function ConnectEm({ meta, dateKey, onFinish, result }: {
  meta: GameMeta; dateKey: string; onFinish: () => void; result?: { score: number; maxScore: number } | null;
}) {
  const [puzzle, setPuzzle] = useState<ConnectPuzzle | null>(null);
  const [tiles, setTiles] = useState<string[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [solved, setSolved] = useState<{ theme: string; words: string[] }[]>([]);
  const [mistakes, setMistakes] = useState(0);
  const [message, setMessage] = useState<string | null>(null);
  const [shake, setShake] = useState(false);
  const [phase, setPhase] = useState<Phase>('play');
  const stateKey = `connectem.${dateKey}`;

  useEffect(() => {
    let live = true;
    (async () => {
      let p: ConnectPuzzle | null = await useOverride<ConnectPuzzle>('connectem', dateKey);
      const ovOk = p && Array.isArray(p.groups) && p.groups.length === 4 &&
        p.groups.every((g: any) => g && typeof g.theme === 'string' && Array.isArray(g.words) && g.words.length === 4);
      if (!ovOk) {
        const walls = bank as ConnectPuzzle[];
        p = walls[daysSinceEpoch(dateKey) % walls.length];
      }
      if (!live || !p) return;
      const sig = p.groups.map((g) => g.theme).join('|');
      const saved = loadState<{ tiles: string[]; solved: { theme: string; words: string[] }[]; mistakes: number; sig?: string }>(stateKey);
      const rand = seededRandom(hashStr(dateKey));
      const freshTiles = shuffle(p.groups.flatMap((g) => g.words), rand);
      const savedOk = saved && saved.sig === sig && Array.isArray(saved.tiles) && saved.tiles.length === 16 &&
        Array.isArray(saved.solved) && typeof saved.mistakes === 'number';
      if (savedOk) {
        setPuzzle(p); setTiles(saved.tiles); setSolved(saved.solved); setMistakes(saved.mistakes);
        if (saved.solved.length === 4) setPhase('done');
      } else {
        if (saved) clearState(stateKey);
        setPuzzle(p); setTiles(freshTiles);
      }
    })();
    return () => { live = false; };
  }, [dateKey]);

  const remainingTiles = useMemo(
    () => tiles.filter((t) => !solved.some((g) => g.words.includes(t))),
    [tiles, solved]
  );

  if (result && phase === 'play') {
    return (
      <GameShell meta={meta}>
        <ResultCard meta={meta} verdict={result.score > 0 ? 'Wall conquered.' : 'The wall won today.'}
          score={result.score} maxScore={result.maxScore} />
      </GameShell>
    );
  }
  if (!puzzle) return <GameShell meta={meta}><p>Loading…</p></GameShell>;

  const toggle = (w: string) => {
    if (phase !== 'play') return;
    setMessage(null);
    setSelected((s) => s.includes(w) ? s.filter((x) => x !== w) : s.length < 4 ? [...s, w] : s);
  };

  const submit = () => {
    if (selected.length !== 4) return;
    const group = puzzle.groups.find((g) => selected.every((w) => g.words.includes(w)));
    if (group) {
      const next = [...solved, { theme: group.theme, words: group.words }];
      setSolved(next);
      setSelected([]);
      setMessage('Solved!');
      if (next.length === 4) {
        setPhase('done');
        clearState(stateKey);
        const score = Math.max(0, 100 - mistakes * 10);
        saveResult(meta.id, { dateKey, score, maxScore: 100, completedAt: Date.now(), won: true });
        onFinish();
      } else {
        saveState(stateKey, { tiles, solved: next, mistakes, sig: puzzle.groups.map((g) => g.theme).join('|') });
      }
      return;
    }
    // partial match?
    const best = puzzle.groups
      .map((g) => selected.filter((w) => g.words.includes(w)).length)
      .sort((a, b) => b - a)[0];
    const m = mistakes + 1;
    setMistakes(m);
    setShake(true);
    setTimeout(() => setShake(false), 400);
    setSelected([]);
    saveState(stateKey, { tiles, solved, mistakes: m, sig: puzzle.groups.map((g) => g.theme).join('|') });
    if (m >= MISTAKES_ALLOWED) {
      failWall();
    } else {
      setMessage(best === 3 ? 'So close! 3 of 4…' : 'Not quite.');
    }
  };

  const failWall = () => {
    setSolved(puzzle.groups);
    setPhase('done');
    clearState(stateKey);
    setMessage(null);
    saveResult(meta.id, { dateKey, score: 0, maxScore: 100, completedAt: Date.now(), won: false });
    onFinish();
  };

  const shuffleTiles = () => {
    setTiles((t) => shuffle(t, Math.random));
    setSelected([]);
  };

  const allSolvedOrFailed = phase === 'done';
  const GROUP_COLORS = ['#c9a227', '#2e9e6b', '#2f7fd6', '#7c5cd6'];
  const colorFor = (theme: string) => {
    const idx = puzzle.groups.findIndex((g) => g.theme === theme);
    return GROUP_COLORS[idx >= 0 ? idx : 0];
  };

  return (
    <GameShell meta={meta}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span className="progress-note">Create four groups of four</span>
        <span className="progress-note">Mistakes remaining: {MISTAKES_ALLOWED - mistakes}</span>
      </div>
      <div className="mistakes-dots">
        {Array.from({ length: MISTAKES_ALLOWED }).map((_, i) => (
          <span key={i} className={'dot' + (i < MISTAKES_ALLOWED - mistakes ? '' : ' used')} />
        ))}
      </div>
      {message && <p style={{ textAlign: 'center', fontStyle: 'italic', color: 'var(--burgundy)', fontFamily: 'var(--font-ui)', fontSize: 14 }}>{message}</p>}
      <div className="wall-grid">
        {solved.map((g) => (
          <div className="wall-solved" key={g.theme} style={{ background: colorFor(g.theme) }}>
            <span className="ws-theme">{g.theme}</span>
            <span className="ws-words">{g.words.join(', ')}</span>
          </div>
        ))}
        {!allSolvedOrFailed && remainingTiles.map((w) => (
          <button
            key={w}
            className={'wall-tile' + (selected.includes(w) ? ' sel' : '') + (shake && selected.length === 0 ? ' hint' : '')}
            onClick={() => toggle(w)}
          >{w}</button>
        ))}
      </div>
      {!allSolvedOrFailed ? (
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginTop: 18, flexWrap: 'wrap' }}>
          <button className="btn ghost" onClick={shuffleTiles}>Shuffle</button>
          <button className="btn secondary" onClick={() => setSelected([])} disabled={!selected.length}>Deselect all</button>
          <button className="btn" onClick={submit} disabled={selected.length !== 4}>Submit</button>
        </div>
      ) : (
        <div style={{ textAlign: 'center', marginTop: 18 }}>
          <p style={{ fontStyle: 'italic', color: 'var(--ink-soft)', fontFamily: 'var(--font-ui)', fontSize: 14 }}>
            {solved.length === 4 ? 'A clean sweep of the wall.' : 'Out of guesses – the solutions are shown above.'}
          </p>
        </div>
      )}
    </GameShell>
  );
}
