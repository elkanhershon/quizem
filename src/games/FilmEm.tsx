import { useEffect, useState } from 'react';
import type { GameMeta, GameResult } from '../types';
import { GameShell, HintButton, ResultCard } from '../components/Chrome';
import { ReviewPanel } from '../components/ReviewPanel';
import { answerMatches, dailyPick } from '../lib/dates';
import { saveResult } from '../lib/storage';
import bank from '../../content/banks/filmem.json';
import { useOverride } from '../lib/content';

const LIVES = 3;
const MAX_SCORE = 9;

type CellStatus = 'open' | 'solved' | 'miss';

// The bank stores, per cell, an array of accepted titles (first = canonical).
interface MatrixPuzzle {
  rows: { label: string }[];
  cols: { label: string }[];
  answers: string[][][]; // [row][col] -> accepted titles
}

export function FilmEm({ meta, dateKey, onFinish, result }: {
  meta: GameMeta; dateKey: string; onFinish: () => void; result: GameResult | null;
}) {
  const [puzzle, setPuzzle] = useState<MatrixPuzzle | null>(null);
  const [status, setStatus] = useState<CellStatus[]>(Array(9).fill('open') as CellStatus[]);
  const [values, setValues] = useState<string[]>(Array(9).fill('') as string[]);
  const [active, setActive] = useState(0);
  const [lives, setLives] = useState(LIVES);
  const [message, setMessage] = useState<string | null>(null);
  const [hintText, setHintText] = useState<string | null>(null);
  const [over, setOver] = useState(false);

  useEffect(() => {
    let live = true;
    (async () => {
      const ov = await useOverride<MatrixPuzzle>('filmem', dateKey);
      if (!live) return;
      const ovOk = ov && Array.isArray(ov.rows) && ov.rows.length === 3 && Array.isArray(ov.cols) && ov.cols.length === 3 &&
        Array.isArray(ov.answers) && ov.answers.length === 3 &&
        ov.answers.every((row) => Array.isArray(row) && row.length === 3 && row.every((cell) => Array.isArray(cell) && cell.length > 0));
      const p = ovOk ? ov : dailyPick(bank as MatrixPuzzle[], dateKey);
      setPuzzle(p);
    })();
    return () => { live = false; };
  }, [dateKey]);

  const finish = (finalStatus: CellStatus[], finalValues: string[]) => {
    if (!puzzle) return;
    const score = finalStatus.filter((s) => s === 'solved').length;
    const review: GameResult['review'] = {
      kind: 'matrix',
      rows: puzzle.rows.map((r) => r.label),
      cols: puzzle.cols.map((c) => c.label),
      cells: puzzle.answers.map((row, ri) =>
        row.map((cell, ci) => {
          const idx = ri * 3 + ci;
          return {
            title: cell[0],
            given: finalValues[idx] || '',
            status: finalStatus[idx] === 'solved' ? ('solved' as const) : ('miss' as const),
          };
        })
      ),
    };
    saveResult(meta.id, { dateKey, score, maxScore: MAX_SCORE, completedAt: Date.now(), won: score >= 7, review });
    setStatus(finalStatus);
    setValues(finalValues);
    setOver(true);
    onFinish();
  };

  const submit = (idx: number = active) => {
    if (!puzzle || over) return;
    const row = Math.floor(idx / 3);
    const col = idx % 3;
    const answers = puzzle.answers[row][col];
    const input = values[idx];
    if (!input.trim()) return;
    if (answerMatches(input, answers[0], answers.slice(1))) {
      const nextStatus = [...status];
      nextStatus[idx] = 'solved';
      const nextActive = nextStatus.findIndex((s, i) => s === 'open' && i !== idx);
      setStatus(nextStatus);
      if (nextActive === -1) finish(nextStatus, values);
      else {
        setActive(nextActive);
        setMessage('Correct!');
        setTimeout(() => setMessage(null), 1200);
      }
    } else {
      const l = lives - 1;
      setLives(l);
      setValues(values.map((v, i) => (i === idx ? '' : v)));
      setMessage(`Not on the card – ${l} ${l === 1 ? 'life' : 'lives'} left.`);
      if (l <= 0) {
        const nextStatus = [...status];
        for (let i = 0; i < 9; i++) if (nextStatus[i] === 'open') nextStatus[i] = 'miss';
        finish(nextStatus, values);
      }
    }
  };

  const giveUp = () => {
    if (!puzzle || over) return;
    const nextStatus = [...status];
    nextStatus[active] = 'miss';
    const nextActive = nextStatus.findIndex((s) => s === 'open');
    setStatus(nextStatus);
    if (nextActive === -1) finish(nextStatus, values);
    else {
      setActive(nextActive);
      setMessage(null);
    }
  };

  if (result) {
    const pct = result.maxScore ? result.score / result.maxScore : 0;
    const verdict = pct === 1 ? 'A full house at the pictures.' : pct >= 0.66 ? 'The projectionist salutes you.' : pct >= 0.33 ? 'The matinee is half full.' : 'Closed for refurbishment.';
    return (
      <GameShell meta={meta}>
        <ResultCard meta={meta} verdict={verdict} score={result.score} maxScore={result.maxScore} />
        {result.review && <ReviewPanel doc={result.review} />}
      </GameShell>
    );
  }
  if (!puzzle) return <GameShell meta={meta}><p>Loading…</p></GameShell>;

  return (
    <GameShell meta={meta}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <span className="progress-note">A film matching its row + column</span>
        <span className="progress-note">Lives: {lives}</span>
      </div>
      <div className="mistakes-dots">
        {Array.from({ length: LIVES }).map((_, i) => (
          <span key={i} className={'dot' + (i < lives ? '' : ' used')} />
        ))}
      </div>
      {message && <p style={{ textAlign: 'center', fontStyle: 'italic', color: 'var(--burgundy)', margin: '8px 0' }}>{message}</p>}
      <div className="film-matrix" style={{ gridTemplateColumns: 'minmax(76px, 100px) repeat(3, 1fr)' }}>
        <div className="fm-cell fm-corner" />
        {puzzle.cols.map((c, ci) => (
          <div className="fm-cell head" key={'c' + ci}>{c.label}</div>
        ))}
        {puzzle.rows.map((r, ri) => (
          <div style={{ display: 'contents' }} key={'r' + ri}>
            <div className="fm-cell head">{r.label}</div>
            {[0, 1, 2].map((ci) => {
              const idx = ri * 3 + ci;
              const st = status[idx];
              let cls = 'fm-cell';
              if (st === 'solved') cls += ' solved';
              else if (st === 'miss') cls += ' miss';
              else if (idx === active) cls += ' active';
              return (
                <div
                  key={idx}
                  className={cls}
                  onClick={() => st === 'open' && setActive(idx)}
                  style={st === 'open' ? { cursor: 'pointer' } : undefined}
                >
                  {st === 'open' ? (
                    <input
                      ref={(el) => { if (el && idx === active) el.focus(); }}
                      value={values[idx]}
                      onChange={(e) => setValues(values.map((v, i) => (i === idx ? e.target.value : v)))}
                      onFocus={() => setActive(idx)}
                      onKeyDown={(e) => { if (e.key === 'Enter') submit(idx); }}
                      placeholder="Film?"
                      aria-label={`Row ${ri + 1}, column ${ci + 1}`}
                    />
                  ) : st === 'solved' ? (
                    <span style={{ color: 'var(--good)', fontWeight: 600 }}>{values[idx] || puzzle.answers[ri][ci][0]}</span>
                  ) : (
                    <span>
                      <span className="fm-reveal">{puzzle.answers[ri][ci][0]}</span>
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>
      {!over && (
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginTop: 14 }}>
          <button className="btn" onClick={() => submit(active)} disabled={!values[active].trim()}>Submit</button>
          <button className="btn ghost" onClick={giveUp}>Give up on this cell</button>
        </div>
      )}
      {!over && (
        <>
          <HintButton
            game={meta.id}
            dateKey={dateKey}
            maxScore={MAX_SCORE}
            onHint={() => {
              const row = Math.floor(active / 3);
              const col = active % 3;
              const title = puzzle.answers[row][col][0];
              setHintText(`This cell's film starts with \u201C${title.trim()[0]}\u201D`);
            }}
          />
          {hintText && (
            <p style={{ textAlign: 'center', fontStyle: 'italic', color: 'var(--burgundy)', fontSize: 14, margin: '8px 0 0' }}>{hintText}</p>
          )}
        </>
      )}
      {over && (
        <p style={{ textAlign: 'center', fontStyle: 'italic', color: 'var(--ink-soft)', marginTop: 12 }}>
          {status.every((s) => s === 'solved') ? 'Nine for nine – the grid is yours.' : lives <= 0 ? 'Out of lives – the missing titles are revealed.' : 'The grid is complete.'}
        </p>
      )}
    </GameShell>
  );
}
