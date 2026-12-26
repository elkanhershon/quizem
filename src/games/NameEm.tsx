import { useEffect, useState } from 'react';
import type { GameMeta, GameResult, PointlessPuzzle, PointlessRound } from '../types';
import { GameShell, HintButton, ResultCard } from '../components/Chrome';
import { ReviewPanel } from '../components/ReviewPanel';
import { answerMatches, dailyPick } from '../lib/dates';
import { saveResult, saveState, loadState, clearState } from '../lib/storage';
import bank from '../../content/banks/nameem.json';
import { useOverride } from '../lib/content';

const SLOTS = 3;
const WIN_TARGET = 60; // final score (100 − points) needed to win
const ROUNDS = 5;

type Given = { answer: string; points: number; incorrect?: boolean };
type SavedState = { roundIdx: number; given: Given[][]; sig?: string };
type ListRound = Extract<PointlessRound, { kind: 'list' }>;

const BANK = bank as unknown as PointlessPuzzle[];

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

const puzzleSig = (p: PointlessPuzzle) =>
  p.rounds.map((r) => r.category).join('|');

const isValidGiven = (g: any): g is Given[][] =>
  Array.isArray(g) && g.length === ROUNDS && g.every((r) =>
    Array.isArray(r) && r.every((a) => a && typeof a.answer === 'string' && typeof a.points === 'number' && isFinite(a.points)));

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
  meta: GameMeta; dateKey: string; onFinish: () => void; result: GameResult | null;
}) {
  const stateKey = `nameem.${dateKey}`;
  const [puzzle, setPuzzle] = useState<PointlessPuzzle | null>(null);
  const [roundIdx, setRoundIdx] = useState(0);
  const [given, setGiven] = useState<Given[][]>(Array.from({ length: ROUNDS }, () => []));
  const [typed, setTyped] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [finalScore, setFinalScore] = useState<number | null>(null);
  const [hintText, setHintText] = useState<string | null>(null);

  const finishWith = (g: Given[][], p?: PointlessPuzzle | null) => {
    const total = g.reduce((s, r) => s + (r || []).reduce((t, a) => t + a.points, 0), 0);
    const score = Math.max(0, 100 - total);
    clearState(stateKey);
    const pz = p ?? puzzle;
    const review: GameResult['review'] = pz ? {
      kind: 'pointless',
      rounds: pz.rounds.map((r, i) => ({
        category: r.category,
        prompt: r.kind === 'list' ? r.prompt : undefined,
        board: r.answers.map((a) => ({ answer: a.answer, points: a.points })),
        given: (g[i] || []).map((x) => ({ answer: x.answer, points: x.points, incorrect: x.incorrect })),
      })),
    } : undefined;
    const stored = saveResult(meta.id, { dateKey, score, maxScore: 100, completedAt: Date.now(), won: score >= WIN_TARGET, review });
    setGiven(g);
    setFinalScore(stored.score);
    setDone(true);
    onFinish();
  };

  useEffect(() => {
    let live = true;
    (async () => {
      let p: PointlessPuzzle | null = await useOverride<PointlessPuzzle>('nameem', dateKey);
      if (!live) return;
      // accept overrides only if well-formed and all-list (grid rounds were retired)
      const ovOk = p && Array.isArray(p.rounds) && p.rounds.length === ROUNDS &&
        p.rounds.every((r: any) => r && r.kind === 'list' && Array.isArray(r.answers) && r.answers.length > 0);
      if (!ovOk) {
        p = dailyPick(BANK, dateKey);
      }
      if (!live || !p) return;
      const saved = loadState<SavedState>(stateKey);
      const sigOk = !saved?.sig || saved.sig === puzzleSig(p);
      const idxOk = saved && Number.isInteger(saved.roundIdx) && saved.roundIdx >= 0 && saved.roundIdx <= ROUNDS;
      if (saved && sigOk && idxOk && isValidGiven(saved.given)) {
        if (saved.roundIdx >= ROUNDS) {
          setPuzzle(p);
          finishWith(saved.given, p);
          return;
        }
        setPuzzle(p);
        setRoundIdx(saved.roundIdx);
        setGiven(saved.given);
      } else {
        if (saved) clearState(stateKey);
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
  const [didYouMean, setDidYouMean] = useState<string | null>(null);

  const persist = (g: Given[][], idx: number) => {
    if (puzzle) saveState(stateKey, { roundIdx: idx, given: g, sig: puzzleSig(puzzle) });
  };

  // small edit-distance for spell suggestions
  const editDistance = (a: string, b: string): number => {
    const m = a.length, n = b.length;
    const dp: number[][] = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)]);
    for (let j = 0; j <= n; j++) dp[0][j] = j;
    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        dp[i][j] = Math.min(
          dp[i - 1][j] + 1,
          dp[i][j - 1] + 1,
          dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
        );
      }
    }
    return dp[m][n];
  };

  const recordIncorrect = (raw: string) => {
    if (!round || roundGiven.length >= SLOTS) return;
    const q = raw.trim();
    if (!q) return;
    const next = [...roundGiven, { answer: q, points: 100, incorrect: true }];
    const g = given.map((x, i) => (i === roundIdx ? next : x));
    setGiven(g);
    setTyped('');
    setDidYouMean(null);
    setMsg('Not on the board – that answer scores 100 points.');
    persist(g, roundIdx);
  };

  const submitListAnswer = (raw: string) => {
    if (!round || !isList(round) || roundGiven.length >= SLOTS) return;
    const q = raw.trim();
    if (!q) return;
    setDidYouMean(null);
    const match = round.answers.find((a) => answerMatches(q, a.answer));
    if (!match) {
      // spell-correction suggestion instead of an autocomplete list
      const nq = norm(q);
      const taken = new Set(roundGiven.map((g) => norm(g.answer)));
      const close = round.answers
        .filter((a) => !taken.has(norm(a.answer)))
        .map((a) => ({ a, d: editDistance(nq, norm(a.answer)) }))
        .filter((x) => x.d <= Math.max(2, Math.floor(nq.length / 4)))
        .sort((x, y) => x.d - y.d)[0];
      if (close) {
        setDidYouMean(close.a.answer);
        setMsg(null);
      } else {
        recordIncorrect(q);
      }
      return;
    }
    if (roundGiven.some((g) => g.answer === match.answer)) {
      setMsg('You’ve given that one already.');
      return;
    }
    const next = [...roundGiven, { answer: match.answer, points: match.points }];
    const g = given.map((x, i) => (i === roundIdx ? next : x));
    setGiven(g);
    setTyped('');
    setMsg(match.points <= 2 ? '🏆 A pointless answer!' : null);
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
        {result.review && <ReviewPanel doc={result.review} />}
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
                <div className={'pp-slot filled' + (g.incorrect ? ' incorrect' : '')} key={i}>
                  <span className="pp-slot-a">
                    {g.incorrect && <span className="pp-wrong-mark">✗ </span>}
                    {g.answer}{!g.incorrect && g.points <= 2 ? ' 🏆' : ''}
                    {g.incorrect && <span className="pp-incorrect-label"> – incorrect</span>}
                  </span>
                  <span className={'pp-points' + (g.incorrect ? ' bad' : '')}>{g.points}</span>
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
                onChange={(e) => { setTyped(e.target.value); setMsg(null); setDidYouMean(null); }}
                onKeyDown={(e) => { if (e.key === 'Enter') submitListAnswer(typed); }}
              />
              {didYouMean && (
                <div className="pp-didyoumean">
                  <span>Did you mean <b>{didYouMean}</b>?</span>
                  <button className="btn secondary" style={{ padding: '6px 16px', fontSize: 13 }}
                    onClick={() => { setTyped(didYouMean); submitListAnswer(didYouMean); }}>
                    Yes, submit it
                  </button>
                  <button className="btn ghost" style={{ padding: '6px 16px', fontSize: 13 }}
                    onClick={() => recordIncorrect(typed)}>
                    No, that’s wrong
                  </button>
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
      ) : null}

      {msg && (
        <p style={{ textAlign: 'center', fontStyle: 'italic', color: 'var(--burgundy)', marginTop: 10 }}>{msg}</p>
      )}

      {list && slotsLeft > 0 && (
        <>
          <HintButton
            game={meta.id}
            dateKey={dateKey}
            maxScore={100}
            onHint={() => {
              const remaining = (round as ListRound).answers
                .filter((a) => !roundGiven.some((g) => g.answer === a.answer))
                .sort((a, b) => a.points - b.points);
              const best = remaining[0];
              if (best) setHintText(`An answer on the board starts with \u201C${best.answer.trim()[0]}\u201D (${best.points} pts)`);
            }}
          />
          {hintText && (
            <p style={{ textAlign: 'center', fontStyle: 'italic', color: 'var(--burgundy)', fontSize: 14, margin: '8px 0 0' }}>{hintText}</p>
          )}
        </>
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
