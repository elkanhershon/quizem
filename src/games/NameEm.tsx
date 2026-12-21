import { useEffect, useMemo, useState } from 'react';
import type { GameMeta, PointlessPuzzle, PointlessRound } from '../types';
import { GameShell, ResultCard } from '../components/Chrome';
import { answerMatches, dailyPick } from '../lib/dates';
import { saveResult, saveState, loadState, clearState } from '../lib/storage';
import bank from '../../content/banks/nameem.json';
import { useOverride } from '../lib/content';

const SLOTS = 3;
const WIN_TARGET = 60; // final score (100 − points) needed to win
const ROUNDS = 5;

type Given = { answer: string; points: number };
type SavedState = { roundIdx: number; given: Given[][] };
type ListRound = Extract<PointlessRound, { kind: 'list' }>;

const BANK = bank as unknown as PointlessPuzzle[];

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

function isList(r: PointlessRound): r is ListRound {
  return r.kind === 'list';
}

function verdictFor(score: number): string {
  if (score >= 90) return 'A pointless masterpiece.';
  if (score >= 75) return 'Admirably obscure.';
  if (score >= WIN_TARGET) return 'A very tidy score.';
  if (score >= 40) return 'Respectably middle-of-the-road.';
  if (score >= 20) return 'The crowd was with you, alas.';
  return 'Mainstream tastes today.';
}

const FOOTNOTE = 'Points are our estimate of how many out of 100 people surveyed would give each answer.';

export function NameEm({ meta, dateKey, onFinish, result }: {
  meta: GameMeta; dateKey: string; onFinish: () => void; result: { score: number; maxScore: number } | null;
}) {
  const stateKey = `nameem.${dateKey}`;
  const [puzzle, setPuzzle] = useState<PointlessPuzzle | null>(null);
  const [roundIdx, setRoundIdx] = useState(0);
  const [given, setGiven] = useState<Given[][]>(Array.from({ length: ROUNDS }, () => []));
  const [typed, setTyped] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [finalScore, setFinalScore] = useState<number | null>(null);

  const finishWith = (g: Given[][]) => {
    const total = g.reduce((s, r) => s + (r || []).reduce((t, a) => t + a.points, 0), 0);
    const score = Math.max(0, 100 - total);
    clearState(stateKey);
    saveResult(meta.id, { dateKey, score, maxScore: 100, completedAt: Date.now(), won: score >= WIN_TARGET });
    setGiven(g);
    setFinalScore(score);
    setDone(true);
    onFinish();
  };

  useEffect(() => {
    let live = true;
    (async () => {
      let p: PointlessPuzzle | null = await useOverride<PointlessPuzzle>('nameem', dateKey);
      if (!live) return;
      if (!p || !Array.isArray(p.rounds) || p.rounds.length !== ROUNDS) {
        p = dailyPick(BANK, dateKey);
      }
      if (!live || !p) return;
      const saved = loadState<SavedState>(stateKey);
      if (saved && Array.isArray(saved.given) && saved.given.length === ROUNDS) {
        if (saved.roundIdx >= ROUNDS) {
          setPuzzle(p);
          finishWith(saved.given);
          return;
        }
        setPuzzle(p);
        setRoundIdx(saved.roundIdx);
        setGiven(saved.given);
      } else {
        setPuzzle(p);
        setGiven(Array.from({ length: ROUNDS }, () => []));
      }
    })();
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dateKey]);

  const round: PointlessRound | null = puzzle ? puzzle.rounds[roundIdx] ?? null : null;
  const roundGiven: Given[] = given[roundIdx] ?? [];
  const totalPoints = given.reduce((s, r) => s + (r || []).reduce((t, a) => t + a.points, 0), 0);

  const suggestions = useMemo(() => {
    if (!round || !isList(round)) return [];
    const q = norm(typed.trim());
    if (!q) return [];
    const taken = new Set(roundGiven.map((g) => norm(g.answer)));
    return round.answers
      .filter((a) => !taken.has(norm(a.answer)) && norm(a.answer).includes(q))
      .slice(0, 6);
  }, [typed, round, roundGiven]);

  const persist = (g: Given[][], idx: number) => saveState(stateKey, { roundIdx: idx, given: g });

  const submitListAnswer = (raw: string) => {
    if (!round || !isList(round) || roundGiven.length >= SLOTS) return;
    const q = raw.trim();
    if (!q) return;
    const match = round.answers.find((a) => answerMatches(q, a.answer));
    if (!match) {
      setMsg('Not one of our answers – try something else.');
      return;
    }
    if (roundGiven.some((g) => g.answer === match.answer)) {
      setMsg('You\'ve given that one already.');
      return;
    }
    const next = [...roundGiven, { answer: match.answer, points: match.points }];
    const g = given.map((x, i) => (i === roundIdx ? next : x));
    setGiven(g);
    setTyped('');
    setMsg(match.points <= 2 ? '🏆 A pointless answer!' : null);
    persist(g, roundIdx);
  };

  const pickGrid = (i: number) => {
    if (!round || round.kind !== 'grid' || roundGiven.length >= SLOTS) return;
    const a = round.answers[i];
    if (!a || roundGiven.some((g) => g.answer === a.answer)) return;
    const next = [...roundGiven, { answer: a.answer, points: a.points }];
    const g = given.map((x, k) => (k === roundIdx ? next : x));
    setGiven(g);
    setMsg(a.points <= 2 ? '🏆 A pointless answer!' : null);
    persist(g, roundIdx);
  };

  const nextRound = () => {
    if (!puzzle) return;
    setTyped('');
    setMsg(null);
    const nextIdx = roundIdx + 1;
    if (nextIdx >= ROUNDS) {
      finishWith(given);
      return;
    }
    setRoundIdx(nextIdx);
    persist(given, nextIdx);
  };

  if (result) {
    return (
      <GameShell meta={meta}>
        <ResultCard
          meta={meta}
          verdict={verdictFor(result.score)}
          score={result.score}
          maxScore={result.maxScore}
          sub={result.score >= WIN_TARGET ? 'Target beaten – nicely niche.' : 'Target: 60 or more.'}
        >
          <p className="pp-foot">{FOOTNOTE}</p>
        </ResultCard>
      </GameShell>
    );
  }

  if (done && finalScore !== null) {
    return (
      <GameShell meta={meta}>
        <ResultCard
          meta={meta}
          verdict={verdictFor(finalScore)}
          score={finalScore}
          maxScore={100}
          sub={finalScore >= WIN_TARGET ? 'Target beaten – nicely niche.' : 'Target: 60 or more.'}
        >
          <p className="pp-foot">{FOOTNOTE}</p>
        </ResultCard>
      </GameShell>
    );
  }

  if (!puzzle || !round) {
    return <GameShell meta={meta}><p>Loading…</p></GameShell>;
  }

  const list = isList(round);
  const slotsLeft = SLOTS - roundGiven.length;

  return (
    <GameShell meta={meta}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <span className="progress-note">Round {roundIdx + 1} of {ROUNDS}</span>
        <span className="progress-note">Points scored: {totalPoints}</span>
      </div>
      <p className="pp-targetnote">
        Fewer points is better – your final score is 100 minus the points you collect. Score {WIN_TARGET}+ to win.
      </p>
      <div className="pp-banner">Round {roundIdx + 1}: {round.category}</div>
      {list && <p className="pp-prompt">{round.prompt}</p>}

      {list ? (
        <>
          <div className="pp-slots">
            {Array.from({ length: SLOTS }).map((_, i) => {
              const g = roundGiven[i];
              return g ? (
                <div className="pp-slot filled" key={i}>
                  <span className="pp-slot-a">{g.answer}{g.points <= 2 ? ' 🏆' : ''}</span>
                  <span className="pp-points">{g.points}</span>
                </div>
              ) : (
                <div className="pp-slot empty" key={i}>Answer {i + 1}</div>
              );
            })}
          </div>
          {slotsLeft > 0 && (
            <div className="pp-answer">
              <input
                className="text-input"
                placeholder="Type an answer…"
                value={typed}
                autoFocus
                onChange={(e) => { setTyped(e.target.value); setMsg(null); }}
                onKeyDown={(e) => { if (e.key === 'Enter') submitListAnswer(typed); }}
              />
              {suggestions.length > 0 && (
                <div className="pp-suggest">
                  {suggestions.map((a) => (
                    <button key={a.answer} className="pp-suggest-item" onClick={() => submitListAnswer(a.answer)}>
                      {a.answer}
                    </button>
                  ))}
                </div>
              )}
              <div style={{ display: 'flex', gap: 10, marginTop: 10 }}>
                <button className="btn" onClick={() => submitListAnswer(typed)} disabled={!typed.trim()}>
                  Submit answer
                </button>
              </div>
            </div>
          )}
        </>
      ) : round.kind === 'grid' ? (
        <table className="pp-table">
          <thead>
            <tr><th>{round.category}</th><th style={{ width: 130 }}>Your pick</th></tr>
          </thead>
          <tbody>
            {round.prompts.map((pr, i) => {
              const a = round.answers[i];
              if (!a) return null;
              const picked = roundGiven.find((g) => g.answer === a.answer);
              return (
                <tr key={i} className={picked ? 'pp-picked' : ''}>
                  <td>{pr}</td>
                  <td className="pp-pick-cell">
                    {picked ? (
                      <span className="pp-points">
                        {picked.answer}{picked.points <= 2 ? ' 🏆' : ''} · {picked.points}
                      </span>
                    ) : slotsLeft > 0 ? (
                      <button className="btn secondary pp-pick-btn" onClick={() => pickGrid(i)}>
                        Pick ({slotsLeft} left)
                      </button>
                    ) : (
                      <span className="pp-muted">–</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      ) : null}

      {msg && (
        <p style={{ textAlign: 'center', fontStyle: 'italic', color: 'var(--burgundy)', marginTop: 10 }}>{msg}</p>
      )}

      <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginTop: 16 }}>
        <button
          className="btn"
          onClick={nextRound}
          disabled={roundGiven.length === 0}
          title={roundGiven.length === 0 ? 'Give at least one answer first' : undefined}
        >
          {roundIdx + 1 >= ROUNDS ? 'See my score' : 'Next round'}
        </button>
      </div>
      {roundGiven.length === 0 && (
        <p className="pp-foot" style={{ marginTop: 8 }}>Give at least one answer to move on to the next round.</p>
      )}

      <p className="pp-foot">{FOOTNOTE}</p>
    </GameShell>
  );
}
