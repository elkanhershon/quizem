import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { ConnectPuzzle, GameMeta, GameResult } from '../types';
import { GameShell, HintButton, ResultCard } from '../components/Chrome';
import { ReviewPanel } from '../components/ReviewPanel';
import { seededRandom, shuffle, hashStr, daysSinceEpoch } from '../lib/dates';
import { saveResult, saveState, loadState, clearState } from '../lib/storage';
import bank from '../../content/banks/connectem.json';
import { useOverride } from '../lib/content';

type Phase = 'play' | 'done';
const MISTAKES_ALLOWED = 4;

// A wall tile whose label always fits inside the tile and the page:
// two-word items wrap at the space, a single long word shrinks (measured
// with the real font via canvas), and as a last resort the word breaks
// rather than overflowing. Re-fits on resize and once webfonts have loaded.
function WallTile({ word, selected, shake, onClick }: { word: string; selected: boolean; shake: boolean; onClick: () => void }) {
  const ref = useRef<HTMLButtonElement | null>(null);
  const [fontSize, setFontSize] = useState(13);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => {
      const cs = getComputedStyle(el);
      const avail = el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)
        - parseFloat(cs.borderLeftWidth) - parseFloat(cs.borderRightWidth);
      if (avail <= 0) return;
      const ctx = document.createElement('canvas').getContext('2d');
      if (!ctx) return;
      ctx.font = `${cs.fontWeight} 13px ${cs.fontFamily}`;
      let maxWord = 0;
      for (const w of word.toUpperCase().split(/\s+/)) { // tiles display uppercase
        maxWord = Math.max(maxWord, ctx.measureText(w).width);
      }
      setFontSize(maxWord > avail ? Math.max(8.5, Math.floor((avail / maxWord) * 13 * 10) / 10) : 13);
    };
    fit();
    document.fonts?.ready.then(fit).catch(() => {});
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, [word]);
  return (
    <button
      ref={ref}
      className={'wall-tile' + (selected ? ' sel' : '') + (shake ? ' hint' : '')}
      style={{ fontSize }}
      onClick={onClick}
    >{word}</button>
  );
}

export function ConnectEm({ meta, dateKey, onFinish, result }: {
  meta: GameMeta; dateKey: string; onFinish: () => void; result?: GameResult | null;
}) {
  const [puzzle, setPuzzle] = useState<ConnectPuzzle | null>(null);
  const [tiles, setTiles] = useState<string[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [solved, setSolved] = useState<{ theme: string; words: string[] }[]>([]);
  const [mistakes, setMistakes] = useState(0);
  const [message, setMessage] = useState<string | null>(null);
  const [shake, setShake] = useState(false);
  const [showThemes, setShowThemes] = useState(false);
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
        {result.review && <ReviewPanel doc={result.review} />}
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
        saveResult(meta.id, { dateKey, score, maxScore: 100, completedAt: Date.now(), won: true,
          review: { kind: 'wall', groups: puzzle.groups, solvedByPlayer: next.length } });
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
    saveResult(meta.id, { dateKey, score: 0, maxScore: 100, completedAt: Date.now(), won: false,
      review: { kind: 'wall', groups: puzzle.groups, solvedByPlayer: solved.length } });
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
    const c = GROUP_COLORS[idx >= 0 ? idx : 0];
    return `color-mix(in srgb, ${c} 75%, #000)`; // deepened like the home tiles
  };

  return (
    <GameShell meta={meta}>
      <div className="wall-status">
        <span className="progress-note">Groups {solved.length}/4</span>
        <span className="wall-mistakes">
          <span className="progress-note">Mistakes left: {MISTAKES_ALLOWED - mistakes}</span>
          <span className="mistakes-dots">
            {Array.from({ length: MISTAKES_ALLOWED }).map((_, i) => (
              <span key={i} className={'dot' + (i < MISTAKES_ALLOWED - mistakes ? '' : ' used')} />
            ))}
          </span>
        </span>
      </div>
      {message && <p className="wall-message">{message}</p>}
      {!allSolvedOrFailed && (
        <div className="wall-hint-row">
          <HintButton game={meta.id} dateKey={dateKey} maxScore={100} onHint={() => setShowThemes(true)} />
        </div>
      )}
      {showThemes && !allSolvedOrFailed && (
        <p className="wall-message">
          The four themes: {puzzle.groups.map((g) => g.theme).join(' · ')}
        </p>
      )}
      <div className="wall-grid">
        {solved.map((g) => (
          <div className="wall-solved" key={g.theme} style={{ background: colorFor(g.theme) }}>
            <span className="ws-theme">{g.theme}</span>
            <span className="ws-words">{g.words.join(', ')}</span>
          </div>
        ))}
        {!allSolvedOrFailed && remainingTiles.map((w) => (
          <WallTile
            key={w}
            word={w}
            selected={selected.includes(w)}
            shake={shake && selected.length === 0}
            onClick={() => toggle(w)}
          />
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
