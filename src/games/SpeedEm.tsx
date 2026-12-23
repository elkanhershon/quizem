import { useEffect, useState } from 'react';
import type { GameMeta, SpeedPuzzle } from '../types';
import { GameShell } from '../components/Chrome';
import { QuestionFlow, QuizResults } from '../components/QuestionFlow';
import { dailyRotation } from '../lib/dates';
import { saveResult } from '../lib/storage';
import bank from '../../content/banks/speedem.json';
import { useOverride } from '../lib/content';

const QUESTIONS_PER_DAY = 10;

export function SpeedEm({ meta, dateKey, onFinish, result }: {
  meta: GameMeta; dateKey: string; onFinish: () => void; result?: { score: number; maxScore: number } | null;
}) {
  const [puzzle, setPuzzle] = useState<SpeedPuzzle | null>(null);
  const [correct, setCorrect] = useState<number | null>(null);

  useEffect(() => {
    let live = true;
    (async () => {
      const ov = await useOverride<SpeedPuzzle>('speedem', dateKey);
      if (!live) return;
      if (ov?.questions?.length) setPuzzle(ov);
      else setPuzzle({ questions: dailyRotation(bank as any, QUESTIONS_PER_DAY, dateKey) });
    })();
    return () => { live = false; };
  }, [dateKey]);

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
      {correct === null ? (
        <QuestionFlow
          meta={meta}
          questions={puzzle.questions}
          secondsPerQuestion={10}
          dateKey={dateKey}
          onDone={(c) => {
            setCorrect(c);
            saveResult(meta.id, { dateKey, score: c, maxScore: puzzle.questions.length, completedAt: Date.now() });
            onFinish();
          }}
        />
      ) : (
        <QuizResults meta={meta} correct={correct} total={puzzle.questions.length} />
      )}
    </GameShell>
  );
}
