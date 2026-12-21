import { useEffect, useState } from 'react';
import type { GameMeta, PressPuzzle } from '../types';
import { GameShell } from '../components/Chrome';
import { QuestionFlow, QuizResults } from '../components/QuestionFlow';
import { weekKey, daysSinceEpoch } from '../lib/dates';
import { saveResult } from '../lib/storage';
import bank from '../../content/banks/pressem.json';
import { useOverride } from '../lib/content';

export function PressEm({ meta, dateKey, onFinish, result }: {
  meta: GameMeta; dateKey: string; onFinish: () => void; result?: { score: number; maxScore: number } | null;
}) {
  const [puzzle, setPuzzle] = useState<PressPuzzle | null>(null);
  const [correct, setCorrect] = useState<number | null>(null);
  const wk = weekKey(new Date(dateKey + 'T00:00:00'));

  useEffect(() => {
    let live = true;
    (async () => {
      const ov = await useOverride<PressPuzzle>('pressem', wk);
      if (!live) return;
      if (ov?.questions?.length) setPuzzle(ov);
      else {
        const sets = bank as PressPuzzle[];
        setPuzzle(sets[daysSinceEpoch(dateKey) % sets.length]);
      }
    })();
    return () => { live = false; };
  }, [wk, dateKey]);

  if (result) {
    return (
      <GameShell meta={meta}>
        <QuizResults meta={meta} correct={result.score} total={result.maxScore} />
      </GameShell>
    );
  }
  if (!puzzle) return <GameShell meta={meta}><p>Loading…</p></GameShell>;

  return (
    <GameShell meta={meta}>
      <p className="progress-note">Week of {wk.replace(/-W/, ' · No. ')}</p>
      {correct === null ? (
        <QuestionFlow
          meta={meta}
          questions={puzzle.questions}
          onDone={(c) => {
            setCorrect(c);
            saveResult(meta.id, { dateKey: wk, score: c, maxScore: puzzle.questions.length, completedAt: Date.now() });
            onFinish();
          }}
        />
      ) : (
        <QuizResults meta={meta} correct={correct} total={puzzle.questions.length} />
      )}
    </GameShell>
  );
}
