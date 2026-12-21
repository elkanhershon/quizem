// Flow for typed-answer questions (with optional multiple-choice mixed in).
import { useState } from 'react';
import type { ChoiceQuestion, FreeQuestion } from '../types';
import type { GameMeta } from '../types';
import { ResultCard } from './Chrome';
import { answerMatches } from '../lib/dates';
import { getStreak } from '../lib/storage';

type Mixed = ChoiceQuestion | FreeQuestion;
export function isChoice(q: Mixed): q is ChoiceQuestion {
  return Array.isArray((q as ChoiceQuestion).choices);
}

export function MixedQuestionFlow({ meta, questions, onDone }: {
  meta: GameMeta;
  questions: Mixed[];
  onDone: (correct: number) => void;
}) {
  const [idx, setIdx] = useState(0);
  const [typed, setTyped] = useState('');
  const [picked, setPicked] = useState<number | null>(null);
  const [answered, setAnswered] = useState(false);
  const [wasRight, setWasRight] = useState(false);
  const [correct, setCorrect] = useState(0);

  const q = questions[idx];
  if (!q) return null;
  const choice = isChoice(q);
  const fq = q as FreeQuestion;

  const submitChoice = (i: number) => {
    const ok = i === (q as ChoiceQuestion).answerIndex;
    setPicked(i);
    setAnswered(true);
    setWasRight(ok);
    if (ok) setCorrect((c) => c + 1);
  };

  const submitTyped = () => {
    const ok = answerMatches(typed, fq.answer, fq.accept || []);
    setAnswered(true);
    setWasRight(ok);
    if (ok) setCorrect((c) => c + 1);
  };

  const next = () => {
    if (idx + 1 >= questions.length) onDone(correct);
    else { setIdx(idx + 1); setTyped(''); setPicked(null); setAnswered(false); }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
        <span className="progress-note">Question {idx + 1} of {questions.length}</span>
        <span className="progress-note">Score {correct}</span>
      </div>
      <div className="card" style={{ marginTop: 12 }}>
        <p style={{ fontSize: 19, lineHeight: 1.45, margin: '0 0 14px' }}>{q.q}</p>
        {choice ? (
          (q as ChoiceQuestion).choices.map((c, i) => {
            let cls = 'choice-btn';
            if (answered) {
              if (i === (q as ChoiceQuestion).answerIndex) cls += ' correct';
              else if (i === picked) cls += ' wrong';
            }
            return (
              <button key={i} className={cls} disabled={answered} onClick={() => submitChoice(i)}>{c}</button>
            );
          })
        ) : (
          <input
            className="text-input"
            placeholder="Your answer…"
            value={typed}
            disabled={answered}
            onChange={(e) => setTyped(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && !answered && typed.trim() && submitTyped()}
            autoFocus
          />
        )}
        {answered && (
          <div style={{ marginTop: 12 }}>
            {!choice && (
              <p style={{ fontSize: 14, color: wasRight ? 'var(--good)' : 'var(--bad)' }}>
                {wasRight ? 'Correct!' : `The answer was ${fq.answer}.`}
              </p>
            )}
            {q.note && <p style={{ fontSize: 13.5, color: 'var(--ink-soft)', fontStyle: 'italic' }}>{q.note}</p>}
            <button className="btn" onClick={next}>
              {idx + 1 >= questions.length ? 'See results' : 'Next question'}
            </button>
          </div>
        )}
        {!answered && !choice && (
          <div style={{ marginTop: 12 }}>
            <button className="btn" onClick={submitTyped} disabled={!typed.trim()}>Submit</button>
          </div>
        )}
      </div>
    </div>
  );
}

export function TypedResults({ meta, correct, total }: { meta: GameMeta; correct: number; total: number }) {
  const streak = getStreak(meta.id);
  const pct = total ? correct / total : 0;
  const verdict = pct === 1 ? 'Immaculate.' : pct >= 0.8 ? 'Excellent.' : pct >= 0.6 ? 'Solid work.' : pct >= 0.4 ? 'Getting there.' : 'We move.';
  return (
    <ResultCard meta={meta} verdict={verdict} score={correct} maxScore={total}
      sub={`Current streak: ${streak} day${streak === 1 ? '' : 's'}`} />
  );
}
