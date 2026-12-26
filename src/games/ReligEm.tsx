import { useEffect, useState } from 'react';
import type { GameMeta, GameResult, ReligPuzzle } from '../types';
import { GameShell } from '../components/Chrome';
import { ReviewPanel } from '../components/ReviewPanel';
import { MixedQuestionFlow, TypedResults } from '../components/MixedFlow';
import { dailyRotation } from '../lib/dates';
import { saveResult } from '../lib/storage';
import bank from '../../content/banks/religem.json';
import { useOverride } from '../lib/content';

const PER_DAY = 5;

export function ReligEm({ meta, dateKey, onFinish, result }: {
  meta: GameMeta; dateKey: string; onFinish: () => void; result?: GameResult | null;
}) {
  const [puzzle, setPuzzle] = useState<ReligPuzzle | null>(null);
  const [correct, setCorrect] = useState<number | null>(null);

  useEffect(() => {
    let live = true;
    (async () => {
      const ov = await useOverride<ReligPuzzle>('religem', dateKey);
      if (!live) return;
      if (ov?.questions?.length) setPuzzle(ov);
      else setPuzzle({ questions: dailyRotation(bank as any, PER_DAY, dateKey) });
    })();
    return () => { live = false; };
  }, [dateKey]);

  if (result) {
    return <GameShell meta={meta}><TypedResults meta={meta} correct={result.score} total={result.maxScore} />{result.review && <ReviewPanel doc={result.review} />}</GameShell>;
  }
  if (!puzzle) return <GameShell meta={meta}><p>Loading…</p></GameShell>;

  return (
    <GameShell meta={meta}>
      {correct === null ? (
        <MixedQuestionFlow
          meta={meta}
          questions={puzzle.questions}
          dateKey={dateKey}
          onDone={(c, items) => {
            setCorrect(c);
            saveResult(meta.id, { dateKey, score: c, maxScore: puzzle.questions.length, completedAt: Date.now(), review: { kind: 'questions', items } });
            onFinish();
          }}
        />
      ) : (
        <TypedResults meta={meta} correct={correct} total={puzzle.questions.length} />
      )}
    </GameShell>
  );
}
