import { useState } from 'react';
import type { GameId } from '../types';
import { Masthead } from '../components/Chrome';
import { GAMES } from '../games/registry';
import { REPO_OWNER, REPO_NAME, REPO_BRANCH } from '../lib/content';

// Templates for each game's override JSON
const TEMPLATES: Record<GameId, string> = {
  speedem: JSON.stringify({ questions: [{ q: 'Which planet is closest to the sun?', choices: ['Venus', 'Mercury', 'Mars', 'Earth'], answerIndex: 1 }] }, null, 2),
  pressem: JSON.stringify({ weekKey: '2026-W01', questions: [{ q: 'In 2025, which country held a general election first?', choices: ['A', 'B', 'C', 'D'], answerIndex: 0 }] }, null, 2),
  connectem: JSON.stringify({ groups: [{ theme: 'Theme', words: ['A', 'B', 'C', 'D'] }] }, null, 2),
  mapem: JSON.stringify({ country: 'Portugal', clues: ['Clue one', 'Clue two', 'Clue three', 'Clue four', 'Clue five'] }, null, 2),
  castem: JSON.stringify({ rounds: [{ movie: 'Example', year: 2020, grid: ['A', 'B'], cast: ['A'] }] }, null, 2),
  chartem: JSON.stringify({ questions: [{ q: 'Who headlined Glastonbury 2025?', choices: ['A', 'B', 'C', 'D'], answerIndex: 0 }] }, null, 2),
  filmem: JSON.stringify({ rows: [{ label: 'R1' }, { label: 'R2' }, { label: 'R3' }], cols: [{ label: 'C1' }, { label: 'C2' }, { label: 'C3' }], answers: [[['Film']], [['Film']], [['Film']]] }, null, 2),
  verseem: JSON.stringify({ passages: [{ passage: 'It was a dark and ____ night', answer: 'stormy', accept: [], poet: 'Anonymous', poetAccept: [] }] }, null, 2),
  nameem: JSON.stringify({ rounds: [{ kind: 'list', category: 'Category', prompt: 'Name anything…', answers: [{ answer: 'Common', points: 45 }] }] }, null, 2),
  religem: JSON.stringify({ questions: [{ q: 'How many books are in the Protestant Old Testament?', answer: '39', accept: ['thirty-nine'] }] }, null, 2)
};

const SCHEDULE_KEYS: Record<GameId, 'date' | 'week'> = {
  speedem: 'date', pressem: 'week', connectem: 'date', mapem: 'date',
  castem: 'date', chartem: 'date', filmem: 'date', verseem: 'date', nameem: 'date', religem: 'date'
};

function weekKeyOf(d = new Date()): string {
  const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dayNum = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((date.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${date.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
}

// Basic client-side validation per game
function validate(game: GameId, data: any): string[] {
  const errs: string[] = [];
  const push = (c: boolean, m: string) => { if (!c) errs.push(m); };
  switch (game) {
    case 'speedem':
      push(Array.isArray(data.questions) && data.questions.length >= 5, 'questions: expected an array of at least 5');
      (data.questions || []).forEach((q: any, i: number) => {
        push(Array.isArray(q.choices) && q.choices.length === 4, `questions[${i}]: needs exactly 4 choices`);
        push(typeof q.answerIndex === 'number' && q.answerIndex >= 0 && q.answerIndex < 4, `questions[${i}]: bad answerIndex`);
      });
      break;
    case 'pressem':
      push(Array.isArray(data.questions) && data.questions.length >= 5, 'questions: expected an array of at least 5');
      push(typeof data.weekKey === 'string', 'weekKey: required');
      break;
    case 'religem':
    case 'chartem':
      push(Array.isArray(data.questions) && data.questions.length >= 3, 'questions: expected an array');
      break;
    case 'connectem':
      push(Array.isArray(data.groups) && data.groups.length === 4, 'groups: expected exactly 4');
      (data.groups || []).forEach((g: any, i: number) => {
        push(Array.isArray(g.words) && g.words.length === 4, `groups[${i}]: needs exactly 4 words`);
      });
      {
        const words = (data.groups || []).flatMap((g: any) => g.words || []);
        push(new Set(words).size === 16, 'all 16 words must be distinct');
      }
      break;
    case 'mapem':
      push(typeof data.country === 'string', 'country: required');
      push(Array.isArray(data.clues) && data.clues.length === 5, 'clues: expected exactly 5');
      break;
    case 'verseem':
      push(Array.isArray(data.passages) && data.passages.length >= 1, 'passages: expected an array');
      break;
    case 'castem':
      push(Array.isArray(data.rounds), 'rounds: expected an array');
      break;
    case 'filmem':
      push(Array.isArray(data.rows) && data.rows.length === 3, 'rows: expected exactly 3');
      push(Array.isArray(data.cols) && data.cols.length === 3, 'cols: expected exactly 3');
      break;
    case 'nameem':
      push(Array.isArray(data.rounds) && data.rounds.length >= 1, 'rounds: expected an array');
      break;
  }
  return errs;
}

export function Builder() {
  const [game, setGame] = useState<GameId>('connectem');
  const [dateKey, setDateKey] = useState(SCHEDULE_KEYS.connectem === 'week' ? weekKeyOf() : new Date().toISOString().slice(0, 10));
  const [text, setText] = useState(TEMPLATES.connectem);
  const [errors, setErrors] = useState<string[]>([]);
  const [downloaded, setDownloaded] = useState(false);

  const meta = GAMES.find((g) => g.id === game)!;
  const isWeek = SCHEDULE_KEYS[game] === 'week';

  const pickGame = (id: GameId) => {
    setGame(id);
    setErrors([]);
    setDownloaded(false);
    setText(TEMPLATES[id]);
    setDateKey(SCHEDULE_KEYS[id] === 'week' ? weekKeyOf() : new Date().toISOString().slice(0, 10));
  };

  const doValidate = () => {
    try {
      const data = JSON.parse(text);
      setErrors(validate(game, data));
    } catch (e: any) {
      setErrors([`Invalid JSON: ${e.message}`]);
    }
  };

  const doDownload = () => {
    const blob = new Blob([text], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${game}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    setDownloaded(true);
  };

  const uploadUrl = `https://github.com/${REPO_OWNER}/${REPO_NAME}/upload/${REPO_BRANCH}/content/daily/${game}`;

  return (
    <>
      <Masthead dateLine="Puzzle Builder" />
      <div className="builder">
        <h2 className="game-title">Set a Puzzle</h2>
        <p className="game-byline">
          Compose a puzzle for any game and day. The default bank serves every day automatically —
          anything you publish here overrides it for that date only.
        </p>
        <hr className="game-rule" />

        <label>1. Choose the game</label>
        <div className="row">
          {GAMES.map((g) => (
            <button key={g.id}
              className={'btn ' + (g.id === game ? '' : 'ghost')}
              onClick={() => pickGame(g.id)}>
              {g.name}
            </button>
          ))}
        </div>

        <label>2. Choose the {isWeek ? 'week (e.g. 2026-W07)' : 'date'}</label>
        <input className="text-input" style={{ maxWidth: 220 }} value={dateKey} onChange={(e) => setDateKey(e.target.value)} />

        <label>3. Paste or edit the puzzle JSON ({meta.name} — {isWeek ? 'weekly' : 'daily'} override)</label>
        <textarea value={text} onChange={(e) => { setText(e.target.value); setDownloaded(false); }} spellCheck={false} />

        <div className="row" style={{ margin: '14px 0' }}>
          <button className="btn secondary" onClick={doValidate}>Validate</button>
          <button className="btn" onClick={doDownload}>Download {game}.json</button>
        </div>

        {errors.length > 0 && (
          <div className="card" style={{ borderColor: 'var(--bad)' }}>
            <b style={{ color: 'var(--bad)' }}>Fix these before publishing:</b>
            <ul>{errors.map((e, i) => <li key={i}>{e}</li>)}</ul>
          </div>
        )}
        {errors.length === 0 && downloaded && (
          <div className="card" style={{ borderColor: 'var(--good)' }}>
            <b style={{ color: 'var(--good)' }}>Downloaded {game}.json — two more steps:</b>
            <ol style={{ lineHeight: 1.6 }}>
              <li>
                Open the{' '}
                <a href={uploadUrl} target="_blank" rel="noreferrer" style={{ color: 'var(--burgundy)' }}>
                  upload page on GitHub
                </a>{' '}
                (content/daily/{game}/ in the repo).
              </li>
              <li>
                Drag the downloaded file in, then rename it to <code>{dateKey}.json</code> in the
                “Commit changes” filename box, and commit. It will appear in the app next launch.
              </li>
            </ol>
          </div>
        )}
      </div>
    </>
  );
}
