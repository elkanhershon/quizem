import { useEffect, useRef, useState } from 'react';
import type { GameMeta, GameResult, VersePuzzle } from '../types';
import { GameShell, HintButton, ResultCard } from '../components/Chrome';
import { ReviewPanel } from '../components/ReviewPanel';
import { answerMatches, dailyRotation } from '../lib/dates';
import { saveResult } from '../lib/storage';
import bank from '../../content/banks/verseem.json';
import { useOverride } from '../lib/content';

const PER_DAY = 5;

export function VerseEm({ meta, dateKey, onFinish, result }: {
  meta: GameMeta; dateKey: string; onFinish: () => void; result?: GameResult | null;
}) {
  const [puzzle, setPuzzle] = useState<VersePuzzle | null>(null);
  const [idx, setIdx] = useState(0);
  const [line, setLine] = useState('');
  const [poet, setPoet] = useState('');
  const [stage, setStage] = useState<'line' | 'poet' | 'revealed'>('line');
  const [lineOk, setLineOk] = useState(false);
  const [poetOk, setPoetOk] = useState(false);
  const [score, setScore] = useState(0);
  const [hintText, setHintText] = useState<string | null>(null);
  const lineGivenRef = useRef<(string | undefined)[]>([]);
  const poetGivenRef = useRef<(string | undefined)[]>([]);

  useEffect(() => {
    let live = true;
    (async () => {
      const ov = await useOverride<VersePuzzle>('verseem', dateKey);
      if (!live) return;
      if (ov?.passages?.length) setPuzzle(ov);
      else setPuzzle({ passages: dailyRotation(bank as any, PER_DAY, dateKey) });
    })();
    return () => { live = false; };
  }, [dateKey]);

  if (result) {
    return (
      <GameShell meta={meta}>
        <ResultCard meta={meta} verdict={result.score >= 9 ? 'The bard bows to you.' : result.score >= 6 ? 'Well versed.' : result.score >= 3 ? 'A respectable reading.' : 'Prose has its merits too.'}
          score={result.score} maxScore={result.maxScore} />
        {result.review && <ReviewPanel doc={result.review} />}
      </GameShell>
    );
  }
  if (!puzzle) return <GameShell meta={meta}><p>Loading…</p></GameShell>;

  const p = puzzle.passages[idx];
  const [before, after] = p.passage.split(/_{2,}/);

  const checkLine = () => {
    const ok = answerMatches(line, p.answer, p.accept || []);
    lineGivenRef.current[idx] = line.trim();
    setLineOk(ok);
    if (ok) setScore((s) => s + 1);
    setStage('poet');
  };

  const checkPoet = () => {
    const ok = poet.trim() && answerMatches(poet, p.poet, p.poetAccept || []);
    poetGivenRef.current[idx] = poet.trim();
    setPoetOk(!!ok);
    if (ok) setScore((s) => s + 1);
    setStage('revealed');
  };

  const skipPoet = () => {
    setPoetOk(false);
    setStage('revealed');
  };

  const next = () => {
    if (idx + 1 >= puzzle.passages.length) {
      saveResult(meta.id, { dateKey, score, maxScore: puzzle.passages.length * 2, completedAt: Date.now(),
        review: { kind: 'verse', items: puzzle.passages.map((ps, i) => ({
          passage: ps.passage, answer: ps.answer, poet: ps.poet, work: ps.work,
          lineGiven: lineGivenRef.current[i], poetGiven: poetGivenRef.current[i],
        })) } });
      onFinish();
    } else {
      setIdx(idx + 1); setLine(''); setPoet(''); setStage('line'); setLineOk(false); setPoetOk(false); setHintText(null);
    }
  };

  return (
    <GameShell meta={meta}>
      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
        <span className="progress-note">Passage {idx + 1} of {puzzle.passages.length}</span>
        <span className="progress-note">Score {score}</span>
      </div>
      <div className="card" style={{ marginTop: 12 }}>
        <p style={{ fontSize: 19, lineHeight: 1.6, fontStyle: 'italic' }}>
          {before}
          {stage === 'line' ? (
            <input
              className="text-input"
              style={{ display: 'inline-block', width: 180, margin: '0 6px', fontStyle: 'italic' }}
              value={line}
              onChange={(e) => setLine(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && line.trim() && checkLine()}
              placeholder="…"
              autoFocus
            />
          ) : (
            <span style={{ color: lineOk ? 'var(--good)' : 'var(--bad)', fontWeight: 600, textDecoration: lineOk ? 'none' : 'line-through' }}>
              {line.trim() || '–'}
            </span>
          )}
          {after}
        </p>
        {stage === 'line' && (
          <button className="btn" onClick={checkLine} disabled={!line.trim()}>Complete the line</button>
        )}
        {stage === 'poet' && (
          <div>
            <p style={{ fontSize: 14, color: lineOk ? 'var(--good)' : 'var(--bad)', margin: '6px 0 10px' }}>
              {lineOk ? `Correct – the line reads "${p.answer}".` : `Not quite – the line reads "${p.answer}".`}
            </p>
            <label style={{ fontSize: 14 }}>Bonus point – who wrote it?</label>
            <input
              className="text-input"
              style={{ margin: '6px 0 10px' }}
              value={poet}
              onChange={(e) => setPoet(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && checkPoet()}
              placeholder="The poet…"
              autoFocus
            />
            <button className="btn" onClick={checkPoet}>Submit name</button>
            <button className="btn ghost" style={{ marginLeft: 8 }} onClick={skipPoet}>Skip</button>
          </div>
        )}
        {stage === 'revealed' && (
          <div>
            <p style={{ fontSize: 14, margin: '6px 0', color: poetOk ? 'var(--good)' : 'var(--bad)' }}>
              {poetOk ? `Bonus point!` : `By ${p.poet}${p.work ? ` – ${p.work}` : ''}.`}
            </p>
            <button className="btn" onClick={next}>
              {idx + 1 >= puzzle.passages.length ? 'See results' : 'Next passage'}
            </button>
          </div>
        )}
        {stage !== 'revealed' && (
          <>
            <HintButton
              game={meta.id}
              dateKey={dateKey}
              maxScore={puzzle.passages.length * 2}
              onHint={() => {
                if (stage === 'line') {
                  setHintText(`The missing word starts with \u201C${p.answer.trim()[0]}\u201D`);
                } else {
                  setHintText(`The writer's name starts with \u201C${p.poet.trim()[0]}\u201D`);
                }
              }}
            />
            {hintText && (
              <p style={{ textAlign: 'center', fontStyle: 'italic', color: 'var(--burgundy)', fontSize: 14, margin: '8px 0 0' }}>{hintText}</p>
            )}
          </>
        )}
      </div>
    </GameShell>
  );
}
