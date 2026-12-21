import { useEffect, useState } from 'react';
import type { GameMeta, MapPuzzle } from '../types';
import { GameShell, ResultCard } from '../components/Chrome';
import { answerMatches, dailyPick } from '../lib/dates';
import { saveResult } from '../lib/storage';
import bank from '../../content/banks/mapem.json';
import { useOverride } from '../lib/content';

const CLUE_SCORES = [100, 75, 50, 30, 15];

export function MapEm({ meta, dateKey, onFinish, result }: {
  meta: GameMeta; dateKey: string; onFinish: () => void; result?: { score: number; maxScore: number } | null;
}) {
  const [puzzle, setPuzzle] = useState<MapPuzzle | null>(null);
  const [clueCount, setClueCount] = useState(1);
  const [guess, setGuess] = useState('');
  const [wrong, setWrong] = useState<string[]>([]);
  const [solved, setSolved] = useState<number | null>(null); // clue index it was solved on
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let live = true;
    (async () => {
      const ov = await useOverride<MapPuzzle>('mapem', dateKey);
      if (!live) return;
      const ovOk = ov && typeof ov.country === 'string' && ov.country.trim() &&
        Array.isArray(ov.clues) && ov.clues.length === 5 && ov.clues.every((c) => typeof c === 'string' && c.trim());
      if (ovOk) setPuzzle(ov);
      else setPuzzle(dailyPick(bank as MapPuzzle[], dateKey));
    })();
    return () => { live = false; };
  }, [dateKey]);

  if (result) {
    return (
      <GameShell meta={meta}>
        <ResultCard meta={meta} verdict={result.score >= 75 ? 'Cartographer extraordinaire.' : result.score > 0 ? 'Found it – eventually.' : 'Lost at sea.'}
          score={result.score} maxScore={result.maxScore}
          sub={result.score > 0 ? undefined : undefined} />
      </GameShell>
    );
  }
  if (!puzzle) return <GameShell meta={meta}><p>Loading…</p></GameShell>;

  const submit = () => {
    if (!guess.trim()) return;
    if (answerMatches(guess, puzzle.country)) {
      const score = CLUE_SCORES[clueCount - 1];
      setSolved(clueCount - 1);
      saveResult(meta.id, { dateKey, score, maxScore: 100, completedAt: Date.now(), won: true });
      onFinish();
    } else if (clueCount >= 5) {
      setFailed(true);
      saveResult(meta.id, { dateKey, score: 0, maxScore: 100, completedAt: Date.now(), won: false });
      onFinish();
    } else {
      setWrong((w) => [...w, guess.trim()]);
      setGuess('');
      setClueCount((c) => c + 1);
    }
  };

  const isOver = solved !== null || failed;

  return (
    <GameShell meta={meta}>
      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
        <span className="progress-note">Guess the country</span>
        <span className="progress-note">Worth {CLUE_SCORES[clueCount - 1]} pts</span>
      </div>
      <div style={{ margin: '14px 0' }}>
        {puzzle.clues.slice(0, isOver ? puzzle.clues.length : clueCount).map((c, i) => (
          <div className={'map-clue' + (i >= clueCount && !isOver ? ' locked' : '')} key={i}>
            <span className="clue-num">Clue {i + 1}.</span>{c}
          </div>
        ))}
      </div>
      {!isOver && (
        <div>
          <input
            className="text-input"
            placeholder="Name the country…"
            value={guess}
            onChange={(e) => setGuess(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && submit()}
            autoFocus
          />
          {wrong.length > 0 && (
            <p style={{ color: 'var(--bad)', fontSize: 14, fontStyle: 'italic' }}>
              Not {wrong[wrong.length - 1]}. Another clue has been revealed (−{CLUE_SCORES[clueCount - 2] - CLUE_SCORES[clueCount - 1]} pts).
            </p>
          )}
          <div style={{ marginTop: 12 }}>
            <button className="btn" onClick={submit} disabled={!guess.trim()}>Submit guess</button>
          </div>
        </div>
      )}
      {isOver && (
        <ResultCard
          meta={meta}
          verdict={failed ? 'Out of clues.' : ['Astonishing.', 'Impressive.', 'Well travelled.', 'A fair guess.', 'Down to the wire.'][solved!]}
          score={failed ? 0 : CLUE_SCORES[solved!]}
          maxScore={100}
          sub={`The answer was ${puzzle.country}.`}
        />
      )}
    </GameShell>
  );
}
