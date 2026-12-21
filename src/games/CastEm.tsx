import { useEffect, useState } from 'react';
import type { CastRound, GameMeta } from '../types';
import { GameShell, ResultCard } from '../components/Chrome';
import { dailyRotation, hashStr, seededRandom, shuffle } from '../lib/dates';
import { saveResult } from '../lib/storage';
import bank from '../../content/banks/castem.json';
import { useOverride } from '../lib/content';

const DECOYS_IN_GRID = 16;
const STRIKES_ALLOWED = 3;
const MAX_PER_ROUND = 4;

interface FilmEntry { title: string; year: number; cast: string[] }
interface CastPuzzleOverride { rounds: CastRound[] }

function buildRound(film: FilmEntry, all: FilmEntry[], seedKey: string): CastRound {
  const castSet = new Set(film.cast);
  const pool = new Set<string>();
  for (const f of all) {
    if (f.title === film.title && f.year === film.year) continue;
    for (const c of f.cast) if (!castSet.has(c)) pool.add(c);
  }
  const decoysNeeded = Math.max(0, DECOYS_IN_GRID - film.cast.length);
  const decoys = shuffle([...pool], seededRandom(hashStr(seedKey))).slice(0, decoysNeeded);
  const grid = shuffle([...film.cast, ...decoys], seededRandom(hashStr(seedKey + '|grid')));
  return { movie: film.title, year: film.year, grid, cast: [...film.cast] };
}

export function CastEm({ meta, dateKey, onFinish, result }: {
  meta: GameMeta; dateKey: string; onFinish: () => void; result: { score: number; maxScore: number } | null;
}) {
  const [rounds, setRounds] = useState<CastRound[] | null>(null);
  const [roundIdx, setRoundIdx] = useState(0);
  const [picked, setPicked] = useState<string[]>([]);   // correct picks
  const [missed, setMissed] = useState<string[]>([]);   // wrong picks
  const [strikes, setStrikes] = useState(0);
  const [scores, setScores] = useState<number[]>([]);
  const [roundOver, setRoundOver] = useState(false);
  const [gameOver, setGameOver] = useState(false);

  useEffect(() => {
    let live = true;
    (async () => {
      const ov = await useOverride<CastPuzzleOverride>('castem', dateKey);
      if (!live) return;
      if (ov?.rounds?.length) {
        setRounds(ov.rounds);
        return;
      }
      const films = dailyRotation(bank as FilmEntry[], 3, dateKey);
      setRounds(films.map((f, i) => buildRound(f, bank as FilmEntry[], `${dateKey}:${i}`)));
    })();
    return () => { live = false; };
  }, [dateKey]);

  const finishGame = (finalScores: number[]) => {
    const total = finalScores.reduce((a, b) => a + b, 0);
    saveResult(meta.id, { dateKey, score: total, maxScore: 12, completedAt: Date.now(), won: total >= 9 });
    setGameOver(true);
    onFinish();
  };

  const endRound = (correctPicks: number, allScores: number[]) => {
    const next = [...allScores, Math.min(MAX_PER_ROUND, correctPicks)];
    setScores(next);
    setRoundOver(true);
    if (next.length === 3) finishGame(next);
  };

  const pickTile = (name: string) => {
    if (!rounds || roundOver || gameOver) return;
    const round = rounds[roundIdx];
    if (picked.includes(name) || missed.includes(name)) return;
    if (round.cast.includes(name)) {
      const next = [...picked, name];
      setPicked(next);
      if (next.length === round.cast.length) endRound(next.length, scores);
    } else {
      const s = strikes + 1;
      setMissed([...missed, name]);
      setStrikes(s);
      if (s >= STRIKES_ALLOWED) endRound(picked.length, scores);
    }
  };

  const nextRound = () => {
    setRoundIdx(roundIdx + 1);
    setPicked([]);
    setMissed([]);
    setStrikes(0);
    setRoundOver(false);
  };

  if (result) {
    const pct = result.maxScore ? result.score / result.maxScore : 0;
    const verdict = pct === 1 ? 'A flawless casting call.' : pct >= 0.75 ? 'Sharp eye for a cast.' : pct >= 0.4 ? 'Some of these faces ring a bell.' : 'Extras only today.';
    return (
      <GameShell meta={meta}>
        <ResultCard meta={meta} verdict={verdict} score={result.score} maxScore={result.maxScore} />
      </GameShell>
    );
  }
  if (!rounds) return <GameShell meta={meta}><p>Loading…</p></GameShell>;

  const round = rounds[roundIdx];
  const remainingCast = round.cast.filter((c) => !picked.includes(c));

  return (
    <GameShell meta={meta}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span className="progress-note">Round {roundIdx + 1} of {rounds.length}</span>
        <span className="progress-note">Strikes: {strikes} of {STRIKES_ALLOWED}</span>
      </div>
      <div className="mistakes-dots">
        {Array.from({ length: STRIKES_ALLOWED }).map((_, i) => (
          <span key={i} className={'dot' + (i < STRIKES_ALLOWED - strikes ? '' : ' used')} />
        ))}
      </div>
      <div className="card" style={{ textAlign: 'center' }}>
        <p className="cast-movie-title">{round.movie}</p>
        <p style={{ margin: '2px 0 0', fontSize: 14, color: 'var(--ink-soft)', fontStyle: 'italic' }}>{round.year}</p>
      </div>
      {roundOver ? (
        <div>
          <div className="card">
            <p style={{ margin: '0 0 10px', fontStyle: 'italic', color: 'var(--burgundy)' }}>
              {missed.length === 0 ? 'A clean round – no decoys caught you.' : 'The round is over. The full cast:'}
            </p>
            {remainingCast.map((c) => (
              <div className="reveal-row" key={c}><span className="r-a">{c}</span><span className="tag">In the cast</span></div>
            ))}
            {remainingCast.length === 0 && <p style={{ margin: 0, color: 'var(--good)', fontSize: 14 }}>Every name found.</p>}
          </div>
          {scores.length < 3 && (
            <div style={{ textAlign: 'center' }}>
              <button className="btn" onClick={nextRound}>Next film</button>
            </div>
          )}
        </div>
      ) : (
        <div className="cast-grid">
          {round.grid.map((name) => {
            let cls = 'cast-tile';
            if (picked.includes(name)) cls += ' hit';
            else if (missed.includes(name)) cls += ' miss';
            return (
              <button key={name} className={cls} onClick={() => pickTile(name)} disabled={picked.includes(name) || missed.includes(name)}>
                {name}
              </button>
            );
          })}
        </div>
      )}
      <p style={{ textAlign: 'center', fontSize: 13, color: 'var(--ink-soft)', marginTop: 12 }}>
        Tap the actors who appear in {round.movie}. Three wrong names and the round ends.
      </p>
    </GameShell>
  );
}
