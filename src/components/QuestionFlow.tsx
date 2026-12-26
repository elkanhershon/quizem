// Shared choice-question flow with optional per-question timer.
import { useEffect, useRef, useState } from 'react';
import type { ChoiceQuestion, ReviewItem } from '../types';
import type { GameMeta } from '../types';
import { HintButton, ResultCard } from './Chrome';
import { getStreak } from '../lib/storage';
import { playPurr } from '../lib/sounds';

export function QuestionFlow({ meta, questions, secondsPerQuestion, onDone, dateKey }: {
  meta: GameMeta;
  questions: ChoiceQuestion[];
  secondsPerQuestion?: number;
  onDone: (correct: number, items: ReviewItem[]) => void;
  dateKey?: string;
}) {
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [correct, setCorrect] = useState(0);
  const [timedOut, setTimedOut] = useState(false);
  const [remaining, setRemaining] = useState(secondsPerQuestion ?? 0);
  const [eliminated, setEliminated] = useState<number | null>(null);
  const deadline = useRef(0);

  const q = questions[idx];
  const itemsRef = useRef<ReviewItem[]>([]);
  const recordItem = (given: string | null, ok: boolean) => {
    if (!q) return;
    itemsRef.current.push({ q: q.q, answer: q.choices[q.answerIndex], given, correct: ok });
  };

  // timer
  useEffect(() => {
    if (!secondsPerQuestion || picked !== null || timedOut) return;
    deadline.current = Date.now() + secondsPerQuestion * 1000;
    setRemaining(secondsPerQuestion);
    const iv = setInterval(() => {
      const left = Math.max(0, (deadline.current - Date.now()) / 1000);
      setRemaining(left);
      if (left <= 0) {
        clearInterval(iv);
        recordItem(null, false);
        setTimedOut(true);
      }
    }, 100);
    return () => clearInterval(iv);
  }, [idx, picked, timedOut, secondsPerQuestion]);

  if (!q) return null;

  const answer = (i: number | null) => {
    const isCorrect = i !== null && i === q.answerIndex;
    recordItem(i !== null ? q.choices[i] : null, isCorrect);
    if (isCorrect) { setCorrect((c) => c + 1); playPurr(); }
    setPicked(i ?? -1);
  };

  const next = () => {
    if (idx + 1 >= questions.length) {
      onDone(correct, itemsRef.current);
    } else {
      setIdx(idx + 1);
      setPicked(null);
      setTimedOut(false);
      setEliminated(null);
    }
  };

  if (idx >= questions.length) return null;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
        <span className="progress-note">Question {idx + 1} of {questions.length}</span>
        <span className="progress-note">Score {correct}</span>
      </div>
      {secondsPerQuestion ? (
        <>
          <div className="timer-bar">
            <div
              className={'fill' + (remaining <= 3 ? ' low' : '')}
              style={{ width: `${(remaining / secondsPerQuestion) * 100}%` }}
            />
          </div>
          <div className="timer-count">{Math.ceil(remaining)}s</div>
        </>
      ) : <div style={{ height: 12 }} />}
      <div className="card">
        <p className="question-text">{q.q}</p>
        {q.choices.map((c, i) => {
          let cls = 'choice-btn';
          if (picked !== null || timedOut) {
            if (i === q.answerIndex) cls += ' correct';
            else if (i === picked) cls += ' wrong';
          }
          const isEliminated = i === eliminated && picked === null && !timedOut;
          return (
            <button
              key={i}
              className={cls}
              disabled={picked !== null || timedOut || isEliminated}
              style={isEliminated ? { opacity: 0.4, textDecoration: 'line-through' } : undefined}
              onClick={() => answer(i)}
            >
              {c}
            </button>
          );
        })}
        {(picked !== null || timedOut) && (
          <div>
            {q.note && <p style={{ fontSize: 13.5, color: 'var(--ink-soft)', fontStyle: 'italic' }}>{q.note}</p>}
            <button className="btn" onClick={next}>
              {idx + 1 >= questions.length ? 'See results' : 'Next question'}
            </button>
          </div>
        )}
      </div>
      {dateKey && picked === null && !timedOut && (
        <HintButton
          game={meta.id}
          dateKey={dateKey}
          maxScore={meta.maxScore}
          onHint={() => {
            const wrong = q.choices.findIndex((_, i) => i !== q.answerIndex && i !== eliminated);
            if (wrong >= 0) setEliminated(wrong);
          }}
        />
      )}
    </div>
  );
}

export function QuizResults({ meta, correct, total, onArchive, verdicts }: {
  meta: GameMeta; correct: number; total: number; onArchive?: () => void; verdicts?: string[];
}) {
  const streak = getStreak(meta.id);
  const pct = total ? correct / total : 0;
  const verdict = pct === 1 ? 'Flawless.' : pct >= 0.8 ? 'Sharp as a tack.' : pct >= 0.6 ? 'Respectable.' : pct >= 0.4 ? 'Room to grow.' : 'A rough day at the office.';
  return (
    <ResultCard meta={meta} verdict={verdict} score={correct} maxScore={total}
      sub={`Current streak: ${streak} day${streak === 1 ? '' : 's'}`}>
      {verdicts && verdicts.length > 0 && (
        <div style={{ textAlign: 'left', marginTop: 8 }}>
          {verdicts.map((v, i) => <div className="reveal-row" key={i}><span>{v}</span></div>)}
        </div>
      )}
      <div style={{ marginTop: 18, display: 'flex', gap: 10, justifyContent: 'center' }}>
        <button className="btn secondary" onClick={onArchive}>View archive</button>
      </div>
    </ResultCard>
  );
}
