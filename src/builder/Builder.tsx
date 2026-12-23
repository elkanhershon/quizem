import { useEffect, useMemo, useState } from 'react';
import type { GameId } from '../types';
import { Masthead } from '../components/Chrome';
import { GAMES } from '../games/registry';
import { REPO_OWNER, REPO_NAME, REPO_BRANCH } from '../lib/content';
import { getToken, saveToken, publishFile } from '../lib/github';
import { fetchSettings } from '../lib/settings';
/* ---------- small form helpers ---------- */

function Field({ label, value, onChange, placeholder, hint }: {
  label: string; value: string; onChange: (v: string) => void; placeholder?: string; hint?: string;
}) {
  return (
    <div style={{ marginBottom: 10 }}>
      <label>{label}</label>
      <input type="text" value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      {hint && <p className="hint">{hint}</p>}
    </div>
  );
}

function Card({ title, onRemove, children }: { title: string; onRemove?: () => void; children: React.ReactNode }) {
  return (
    <div className="field-card">
      <h4>
        <span>{title}</span>
        {onRemove && <button className="mini-btn" onClick={onRemove}>Remove</button>}
      </h4>
      {children}
    </div>
  );
}

const localDateKey = () => {
  const d = new Date();
  return `-` + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
};

const splitList = (s: string) => s.split(',').map((x) => x.trim()).filter(Boolean);

// Stable keys for repeater cards so removing a card never reuses another card's input state.
let keyCounter = 0;
const withKey = <T extends object>(o: T): T & { _key: string } => ({ ...o, _key: `k${++keyCounter}` });
const stripKeys = (v: any): any => {
  if (Array.isArray(v)) return v.map(stripKeys);
  if (v && typeof v === 'object') {
    return Object.fromEntries(
      Object.entries(v).filter(([k]) => k !== '_key').map(([k, val]) => [k, stripKeys(val)])
    );
  }
  return v;
};

// Raw-text input for comma-separated lists (keeps commas while typing).
function CellListInput({ values, onChange }: { values: string[]; onChange: (v: string[]) => void }) {
  const [text, setText] = useState(values.join(', '));
  return (
    <input
      type="text"
      value={text}
      placeholder="Film title(s), comma-separated"
      onChange={(e) => { setText(e.target.value); onChange(splitList(e.target.value)); }}
      onBlur={() => setText(splitList(text).join(', '))}
    />
  );
}

// Comma-separated field that keeps raw text while typing (splitting on every
// keystroke would eat the comma the user is trying to type).
function ListField({ label, values, onChange, placeholder, hint }: {
  label: string; values: string[]; onChange: (v: string[]) => void; placeholder?: string; hint?: string;
}) {
  const [text, setText] = useState(values.join(', '));
  return (
    <div style={{ marginBottom: 10 }}>
      <label>{label}</label>
      <input
        type="text"
        value={text}
        placeholder={placeholder}
        onChange={(e) => { setText(e.target.value); onChange(splitList(e.target.value)); }}
        onBlur={() => setText(splitList(text).join(', '))}
      />
      {hint && <p className="hint">{hint}</p>}
    </div>
  );
}

/* ---------- per-game editors ---------- */

type EditorProps = { data: any; setData: (d: any) => void };

function ChoiceQuestionsEditor({ data, setData, allowTyped }: EditorProps & { allowTyped?: boolean }) {
  const qs = data.questions || [];
  const update = (i: number, patch: any) => {
    const next = [...qs];
    next[i] = { ...next[i], ...patch };
    setData({ ...data, questions: next });
  };
  const add = () => setData({
    ...data,
    questions: [...qs, withKey({ q: '', choices: ['', '', '', ''], answerIndex: 0 })]
  });
  const setType = (i: number, typed: boolean) => {
    const next = [...qs];
    next[i] = typed
      ? { q: qs[i].q, answer: '', accept: [], note: qs[i].note }
      : { q: qs[i].q, choices: ['', '', '', ''], answerIndex: 0, note: qs[i].note };
    setData({ ...data, questions: next });
  };
  return (
    <div>
      {qs.map((q: any, i: number) => (
        <Card key={q._key || i} title={`Question ${i + 1}`} onRemove={() => setData({ ...data, questions: qs.filter((_: any, j: number) => j !== i) })}>
          {allowTyped && (
            <div style={{ marginBottom: 10 }}>
              <label>Answer type</label>
              <select value={Array.isArray(q.choices) ? 'choice' : 'typed'} onChange={(e) => setType(i, e.target.value === 'typed')}>
                <option value="choice">Multiple choice</option>
                <option value="typed">Typed answer</option>
              </select>
            </div>
          )}
          <Field label="Question" value={q.q} onChange={(v) => update(i, { q: v })} placeholder="Type the question…" />
          {Array.isArray(q.choices) ? (
            <div>
              <label>Choices – tap the circle next to the correct one</label>
              {q.choices.map((c: string, ci: number) => (
                <div key={ci} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <input
                    type="radio"
                    name={`correct-${i}`}
                    checked={q.answerIndex === ci}
                    onChange={() => update(i, { answerIndex: ci })}
                    style={{ width: 'auto', margin: 0 }}
                  />
                  <input
                    type="text"
                    value={c}
                    placeholder={`Choice ${ci + 1}`}
                    onChange={(e) => {
                      const choices = [...q.choices];
                      choices[ci] = e.target.value;
                      update(i, { choices });
                    }}
                  />
                </div>
              ))}
            </div>
          ) : (
            <div>
              <Field label="Answer" value={q.answer || ''} onChange={(v) => update(i, { answer: v })} />
              <ListField label="Also accept (comma-separated)" values={q.accept || []} onChange={(v) => update(i, { accept: v })} />
            </div>
          )}
          <Field label="Note shown after answering (optional)" value={q.note || ''} onChange={(v) => update(i, { note: v })} />
        </Card>
      ))}
      <button className="mini-btn" onClick={add}>+ Add question</button>
    </div>
  );
}

function ConnectEditor({ data, setData }: EditorProps) {
  const groups = data.groups || [];
  const update = (i: number, patch: any) => {
    const next = [...groups];
    next[i] = { ...next[i], ...patch };
    setData({ ...data, groups: next });
  };
  return (
    <div>
      <p className="hint">Four groups of four words. The app shuffles all 16 words for the player.</p>
      {groups.map((g: any, i: number) => (
        <Card key={i} title={`Group ${i + 1}`}>
          <Field label="Connection (the theme that links the four words)" value={g.theme} onChange={(v) => update(i, { theme: v })} placeholder="e.g. Things that can follow 'sea'" />
          <label>Words</label>
          {[0, 1, 2, 3].map((wi) => (
            <input
              key={wi}
              type="text"
              value={g.words?.[wi] || ''}
              placeholder={`Word ${wi + 1}`}
              onChange={(e) => {
                const words = [...(g.words || ['', '', '', ''])];
                words[wi] = e.target.value;
                update(i, { words });
              }}
            />
          ))}
        </Card>
      ))}
    </div>
  );
}

function MapEditor({ data, setData }: EditorProps) {
  return (
    <div>
      <Field label="Country (the answer)" value={data.country || ''} onChange={(v) => setData({ ...data, country: v })} />
      <p className="hint">Clue 1 should be the trickiest, clue 5 nearly gives it away. Each wrong guess reveals the next clue.</p>
      {(data.clues || []).map((c: string, i: number) => (
        <Field key={i} label={`Clue ${i + 1}`} value={c} onChange={(v) => {
          const clues = [...data.clues];
          clues[i] = v;
          setData({ ...data, clues });
        }} />
      ))}
    </div>
  );
}

function VerseEditor({ data, setData }: EditorProps) {
  const ps = data.passages || [];
  const update = (i: number, patch: any) => {
    const next = [...ps];
    next[i] = { ...next[i], ...patch };
    setData({ ...data, passages: next });
  };
  return (
    <div>
      {ps.map((p: any, i: number) => (
        <Card key={p._key || i} title={`Passage ${i + 1}`} onRemove={() => setData({ ...data, passages: ps.filter((_: any, j: number) => j !== i) })}>
          <Field label="Passage – use ____ where the missing word goes" value={p.passage} onChange={(v) => update(i, { passage: v })}
            placeholder="Shall I compare thee to a ____ day?" />
          <Field label="Missing word(s)" value={p.answer} onChange={(v) => update(i, { answer: v })} />
          <ListField label="Also accept (comma-separated)" values={p.accept || []} onChange={(v) => update(i, { accept: v })} />
          <Field label="Poet" value={p.poet} onChange={(v) => update(i, { poet: v })} />
          <ListField label="Poet – also accept (comma-separated)" values={p.poetAccept || []} onChange={(v) => update(i, { poetAccept: v })} />
          <Field label="Work (optional)" value={p.work || ''} onChange={(v) => update(i, { work: v })} />
        </Card>
      ))}
      <button className="mini-btn" onClick={() => setData({ ...data, passages: [...ps, withKey({ passage: '', answer: '', accept: [], poet: '', poetAccept: [] })] })}>+ Add passage</button>
    </div>
  );
}

function CastEditor({ data, setData }: EditorProps) {
  const films = data.films || [];
  const update = (i: number, patch: any) => {
    const next = [...films];
    next[i] = { ...next[i], ...patch };
    setData({ ...data, films: next });
  };
  return (
    <div>
      <p className="hint">One film per card – the player names ONE actor from it. List the film's principal cast (comma-separated); any of them is accepted. Five films make a full daily puzzle.</p>
      {films.map((f: any, i: number) => (
        <Card key={f._key || i} title={`Film ${i + 1}`} onRemove={() => setData({ ...data, films: films.filter((_: any, j: number) => j !== i) })}>
          <Field label="Film title" value={f.title} onChange={(v) => update(i, { title: v })} />
          <Field label="Year" value={String(f.year || '')} onChange={(v) => update(i, { year: v })} />
          <Field label="Cast (comma-separated actor names)" value={f.castText || ''}
            onChange={(v) => update(i, { castText: v })}
            hint="6–10 principal cast members. Any one of them scores." />
        </Card>
      ))}
      <button className="mini-btn" onClick={() => setData({ ...data, films: [...films, withKey({ title: '', year: 2020, castText: '' })] })}>+ Add film</button>
    </div>
  );
}

function FilmEditor({ data, setData }: EditorProps) {
  const setLabel = (side: 'rows' | 'cols', i: number, v: string) => {
    const arr = [...(data[side] || [])];
    arr[i] = { label: v };
    setData({ ...data, [side]: arr });
  };
  const setCell = (r: number, c: number, v: string[]) => {
    const answers = (data.answers || []).map((row: string[]) => [...row]);
    answers[r][c] = v;
    setData({ ...data, answers });
  };
  return (
    <div>
      <p className="hint">Three row clues and three column clues. Each cell needs a film that satisfies BOTH. Separate alternative accepted titles with commas (first is the canonical answer).</p>
      <div style={{ display: 'grid', gridTemplateColumns: '120px 1fr 1fr 1fr', gap: 8, alignItems: 'end' }}>
        <div />
        {[0, 1, 2].map((c) => (
          <Field key={c} label={`Column clue ${c + 1}`} value={data.cols?.[c]?.label || ''} onChange={(v) => setLabel('cols', c, v)} placeholder="e.g. Released 1980–2000" />
        ))}
        {[0, 1, 2].map((r) => (
          <div key={r} style={{ display: 'contents' }}>
            <Field label={`Row clue ${r + 1}`} value={data.rows?.[r]?.label || ''} onChange={(v) => setLabel('rows', r, v)} placeholder="e.g. Actor John Cusack" />
            {[0, 1, 2].map((c) => (
              <CellListInput
                key={c}
                values={data.answers?.[r]?.[c] || []}
                onChange={(v) => setCell(r, c, v)}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function NameEditor({ data, setData }: EditorProps) {
  const rounds = data.rounds || [];
  const update = (i: number, patch: any) => {
    const next = [...rounds];
    next[i] = { ...next[i], ...patch };
    setData({ ...data, rounds: next });
  };
  return (
    <div>
      <p className="hint">Pointless-style: points estimate how many of 100 people would give each answer. Niche answers score low. Five rounds per day, each a “name anything” prompt.</p>
      {rounds.map((r: any, i: number) => (
        <Card key={r._key || i} title={`Round ${i + 1}`} onRemove={() => setData({ ...data, rounds: rounds.filter((_: any, j: number) => j !== i) })}>
          <Field label="Category" value={r.category} onChange={(v) => update(i, { category: v })} />
          <Field label="Prompt (the specific question players answer)" value={r.prompt} onChange={(v) => update(i, { prompt: v })}
            placeholder="e.g. Anyone credited in three episodes or more of Stranger Things?" />
          <label>Answers and points</label>
          {(r.answers || []).map((a: any, ai: number) => (
            <div key={ai} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <input type="text" value={a.answer} placeholder="Answer" onChange={(e) => {
                const answers = [...r.answers];
                answers[ai] = { ...answers[ai], answer: e.target.value };
                update(i, { answers });
              }} />
              <input type="number" value={a.points} min={0} max={100} style={{ width: 90 }} onChange={(e) => {
                const answers = [...r.answers];
                answers[ai] = { ...answers[ai], points: Number(e.target.value) };
                update(i, { answers });
              }} />
              <button className="mini-btn" onClick={() => update(i, { answers: r.answers.filter((_: any, j: number) => j !== ai) })}>×</button>
            </div>
          ))}
          <button className="mini-btn" onClick={() => update(i, { answers: [...(r.answers || []), withKey({ answer: '', points: 50 })] })}>+ Add answer</button>
        </Card>
      ))}
      <button className="mini-btn" onClick={() => setData({ ...data, rounds: [...rounds, withKey({ kind: 'list', category: '', prompt: '', answers: [] })] })}>+ Add round</button>
    </div>
  );
}

/* ---------- templates ---------- */

const TEMPLATES: Record<GameId, any> = {
  speedem: { questions: [withKey({ q: '', choices: ['', '', '', ''], answerIndex: 0 })] },
  connectem: { groups: [0, 1, 2, 3].map(() => ({ theme: '', words: ['', '', '', ''] })) },
  mapem: { country: '', clues: ['', '', '', '', ''] },
  castem: { films: [withKey({ title: '', year: 2020, castText: '' })] },
  chartem: { questions: [withKey({ q: '', choices: ['', '', '', ''], answerIndex: 0 })] },
  filmem: {
    rows: [{ label: '' }, { label: '' }, { label: '' }],
    cols: [{ label: '' }, { label: '' }, { label: '' }],
    answers: [[[], [], []], [[], [], []], [[], [], []]]
  },
  verseem: { passages: [withKey({ passage: '', answer: '', accept: [], poet: '', poetAccept: [] })] },
  nameem: { rounds: [withKey({ kind: 'list', category: '', prompt: '', answers: [withKey({ answer: '', points: 50 })] })] },
  religem: { questions: [withKey({ q: '', answer: '', accept: [] })] }
};

const EDITORS: Record<GameId, (p: EditorProps) => React.ReactElement> = {
  speedem: (p) => <ChoiceQuestionsEditor {...p} />,
  connectem: ConnectEditor,
  mapem: MapEditor,
  castem: CastEditor,
  chartem: (p) => <ChoiceQuestionsEditor {...p} allowTyped />,
  filmem: FilmEditor,
  verseem: VerseEditor,
  nameem: NameEditor,
  religem: (p) => <ChoiceQuestionsEditor {...p} allowTyped={false} /> // replaced below
};

// religem uses typed questions only
function ReligEditor({ data, setData }: EditorProps) {
  const qs = data.questions || [];
  const update = (i: number, patch: any) => {
    const next = [...qs];
    next[i] = { ...next[i], ...patch };
    setData({ ...data, questions: next });
  };
  return (
    <div>
      {qs.map((q: any, i: number) => (
        <Card key={q._key || i} title={`Question ${i + 1}`} onRemove={() => setData({ ...data, questions: qs.filter((_: any, j: number) => j !== i) })}>
          <Field label="Question" value={q.q} onChange={(v) => update(i, { q: v })} />
          <Field label="Answer" value={q.answer || ''} onChange={(v) => update(i, { answer: v })} />
          <ListField label="Also accept (comma-separated)" values={q.accept || []} onChange={(v) => update(i, { accept: v })} />
          <Field label="Note (optional)" value={q.note || ''} onChange={(v) => update(i, { note: v })} />
        </Card>
      ))}
      <button className="mini-btn" onClick={() => setData({ ...data, questions: [...qs, withKey({ q: '', answer: '', accept: [] })] })}>+ Add question</button>
    </div>
  );
}
EDITORS.religem = ReligEditor;

/* ---------- validation ---------- */

function validate(game: GameId, data: any): string[] {
  const errs: string[] = [];
  const push = (c: boolean, m: string) => { if (!c) errs.push(m); };
  switch (game) {
    case 'speedem':
    case 'chartem':
      push(Array.isArray(data.questions) && data.questions.length === 10, 'Exactly 10 questions are needed for a daily puzzle');
      (data.questions || []).forEach((q: any, i: number) => {

        push(!!q.q?.trim(), `Question ${i + 1}: text is empty`);
        if (Array.isArray(q.choices)) {
          push(q.choices.every((c: string) => c.trim()), `Question ${i + 1}: all four choices need text`);
          push(q.answerIndex >= 0 && q.answerIndex < 4, `Question ${i + 1}: pick the correct choice`);
        } else {
          push(!!q.answer?.trim(), `Question ${i + 1}: answer is empty`);
        }
      });
      break;
    case 'religem':
      push(Array.isArray(data.questions) && data.questions.length === 5, 'Exactly 5 questions are needed for a daily puzzle');
      (data.questions || []).forEach((q: any, i: number) => {
        push(!!q.q?.trim() && !!q.answer?.trim(), `Question ${i + 1}: needs question and answer`);
      });
      break;
    case 'connectem': {
      push(data.groups?.length === 4, 'Exactly four groups are needed');
      const words = (data.groups || []).flatMap((g: any) => g.words || []);
      push(words.length === 16 && words.every((w: string) => w.trim()), 'All 16 words need text');
      push(new Set(words).size === 16, 'All 16 words must be different');
      (data.groups || []).forEach((g: any, i: number) => push(!!g.theme?.trim(), `Group ${i + 1}: name the connection`));
      break;
    }
    case 'mapem':
      push(!!data.country?.trim(), 'Name the country');
      push((data.clues || []).length === 5 && data.clues.every((c: string) => c.trim()), 'All five clues need text');
      break;
    case 'verseem':
      push((data.passages || []).length === 5, 'Exactly 5 passages are needed for a daily puzzle');
      (data.passages || []).forEach((p: any, i: number) => {
        push(/_{2,}/.test(p.passage || ''), `Passage ${i + 1}: include ____ for the blank`);
        push(!!p.answer?.trim() && !!p.poet?.trim(), `Passage ${i + 1}: needs the missing word and the poet`);
      });
      break;
    case 'castem':
      push((data.films || []).length === 5, 'Exactly 5 films are needed for a daily puzzle');
      (data.films || []).forEach((f: any, i: number) => {
        push(!!f.title?.trim(), `Film ${i + 1}: title is empty`);
        push(splitList(f.castText || '').length >= 3, `Film ${i + 1}: list at least 3 cast members`);
      });
      break;
    case 'filmem':
      push((data.rows || []).every((r: any) => r.label?.trim()), 'All three row clues need text');
      push((data.cols || []).every((c: any) => c.label?.trim()), 'All three column clues need text');
      (data.answers || []).forEach((row: string[], r: number) =>
        row.forEach((cell, c) => push(!!((cell || []).length > 0 && cell[0]?.trim()), `Cell row ${r + 1}, column ${c + 1}: needs a film`)));
      break;
    case 'nameem':
      push((data.rounds || []).length === 5, 'Exactly 5 rounds are needed for a daily puzzle');
      (data.rounds || []).forEach((r: any, i: number) => {
        push(!!r.category?.trim(), `Round ${i + 1}: category is empty`);
        push((r.answers || []).length >= 3, `Round ${i + 1}: add at least 3 answers`);
        (r.answers || []).forEach((a: any, ai: number) =>
          push(!!a.answer?.trim() && Number.isFinite(a.points), `Round ${i + 1}, answer ${ai + 1}: needs text and points`));
      });
      break;
  }
  return errs;
}

/* ---------- clean data for export (strip editor-only fields) ---------- */

function cleanForExport(game: GameId, data: any): any {
  const clone = stripKeys(JSON.parse(JSON.stringify(data)));
  if (game === 'castem') {
    clone.films = (clone.films || []).map((f: any) => ({
      title: f.title,
      year: Number(f.year) || 0,
      cast: splitList(f.castText || '')
    }));
  }
  return clone;
}

/* ---------- main builder ---------- */

export function Builder() {
  const [game, setGame] = useState<GameId>('connectem');
  const [dateKey, setDateKey] = useState(localDateKey());
  const [data, setData] = useState<any>(() => JSON.parse(JSON.stringify(TEMPLATES.connectem)));
  const [errors, setErrors] = useState<string[] | null>(null);
  const [downloaded, setDownloaded] = useState(false);
  const [showJson, setShowJson] = useState(false);
  const [tokenInput, setTokenInput] = useState('');
  const [hasToken, setHasToken] = useState(!!getToken());
  const [publishStatus, setPublishStatus] = useState<{ ok: boolean; text: string; url?: string } | null>(null);
  const [publishing, setPublishing] = useState(false);
  const [seasonal, setSeasonal] = useState(false);
  const [settingsStatus, setSettingsStatus] = useState<string | null>(null);
  const [publishingSettings, setPublishingSettings] = useState(false);

  // Load the currently published site settings (e.g. the seasonal cat).
  useEffect(() => {
    let live = true;
    fetchSettings().then((s) => { if (live) setSeasonal(!!s.seasonal); });
    return () => { live = false; };
  }, []);

  const doPublishSettings = async () => {
    setPublishingSettings(true);
    setSettingsStatus(null);
    const res = await publishFile(
      'content/settings.json',
      JSON.stringify({ seasonal }, null, 2),
      `settings: seasonal cat ${seasonal ? 'on' : 'off'} (via Puzzle Builder)`
    );
    setPublishingSettings(false);
    setSettingsStatus(res.ok
      ? `Published! The seasonal cat is now ${seasonal ? 'ON' : 'OFF'} in the app (devices pick it up within a few minutes).`
      : `Publish failed: ${res.error}`);
  };

  const meta = GAMES.find((g) => g.id === game)!;
  const Editor = EDITORS[game];

  const pickGame = (id: GameId) => {
    setGame(id);
    setData(JSON.parse(JSON.stringify(TEMPLATES[id])));
    setErrors(null);
    setDownloaded(false);
  };

  const exported = useMemo(() => JSON.stringify(cleanForExport(game, data), null, 2), [game, data]);

  const doValidate = () => {
    const errs = validate(game, data);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) errs.unshift('Date must be in YYYY-MM-DD format');
    setErrors(errs);
    return errs.length === 0;
  };

  const doDownload = () => {
    if (!doValidate()) return;
    const blob = new Blob([exported], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${dateKey}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    setDownloaded(true);
  };

  const doPublish = async () => {
    if (!doValidate()) return;
    setPublishing(true);
    setPublishStatus(null);
    const path = `content/daily/${game}/${dateKey}.json`;
    const res = await publishFile(path, exported, `puzzle: ${meta.name} – ${dateKey} (via Puzzle Builder)`);
    setPublishing(false);
    if (res.ok) {
      setPublishStatus({ ok: true, text: 'Published! It is live in the app now (devices pick it up on next launch).', url: res.url });
    } else {
      setPublishStatus({ ok: false, text: `Publish failed: ${res.error}` });
    }
  };

  const uploadUrl = `https://github.com/${REPO_OWNER}/${REPO_NAME}/upload/${REPO_BRANCH}/content/daily/${game}`;

  return (
    <>
      <Masthead dateLine="Puzzle Builder" />
      <div className="builder">
        <h2 className="game-title" style={{ color: 'var(--burgundy)' }}>Set a Puzzle</h2>
        <p className="game-byline">
          Fill in the form, validate, download, and upload the file to GitHub. The default puzzle bank
          serves every day automatically – anything you publish here overrides it for that date only.
        </p>
        <hr className="game-rule" />

        <label>1. Choose the game</label>
        <div className="game-picker">
          {GAMES.map((g) => (
            <button key={g.id} className={'game-chip' + (g.id === game ? ' active' : '')} onClick={() => pickGame(g.id)}>
              {g.name}
            </button>
          ))}
        </div>

        <label>2. Choose the date</label>
        <input type="text" value={dateKey} onChange={(e) => setDateKey(e.target.value)} style={{ maxWidth: 200 }} />
        <p className="hint">Format YYYY-MM-DD. The puzzle goes live for that date on every device.</p>

        <label>3. Fill in the puzzle – {meta.name}</label>
        <Editor data={data} setData={(d) => { setData(d); setDownloaded(false); setErrors(null); }} />

        <div className="row" style={{ margin: '18px 0' }}>
          <button className="btn secondary" onClick={doValidate}>Validate</button>
          {hasToken ? (
            <button className="btn" onClick={doPublish} disabled={publishing}>
              {publishing ? 'Publishing…' : 'Publish to the app'}
            </button>
          ) : (
            <button className="btn" onClick={doDownload}>Download {dateKey}.json</button>
          )}
          <button className="btn ghost" onClick={() => setShowJson((s) => !s)}>{showJson ? 'Hide' : 'Show'} JSON</button>
        </div>

        {errors && errors.length > 0 && (
          <div className="field-card" style={{ borderColor: 'var(--bad)' }}>
            <b style={{ color: 'var(--bad)', fontFamily: 'var(--font-ui)' }}>Fix these before publishing:</b>
            <ul style={{ fontFamily: 'var(--font-ui)', fontSize: 14 }}>{errors.map((e, i) => <li key={i}>{e}</li>)}</ul>
          </div>
        )}
        {errors && errors.length === 0 && (
          <div className="field-card" style={{ borderColor: 'var(--good)' }}>
            <b style={{ color: 'var(--good)', fontFamily: 'var(--font-ui)' }}>Looks good – ready to publish.</b>
          </div>
        )}

        {publishStatus && (
          <div className="field-card" style={{ borderColor: publishStatus.ok ? 'var(--good)' : 'var(--bad)' }}>
            <b style={{ color: publishStatus.ok ? 'var(--good)' : 'var(--bad)', fontFamily: 'var(--font-ui)' }}>
              {publishStatus.text}
            </b>
            {publishStatus.url && (
              <p style={{ fontFamily: 'var(--font-ui)', fontSize: 14, margin: '8px 0 0' }}>
                <a href={publishStatus.url} target="_blank" rel="noreferrer" style={{ color: 'var(--burgundy)', fontWeight: 600 }}>
                  View the committed file on GitHub →
                </a>
              </p>
            )}
          </div>
        )}

        {/* GitHub connection for one-click publishing */}
        <div className="field-card" style={{ marginTop: 22 }}>
          <h4><span>GitHub connection (one-time setup)</span></h4>
          {hasToken ? (
            <div>
              <p className="hint" style={{ marginTop: 0 }}>
                Connected – the <b>Publish to the app</b> button commits your puzzle straight to the repo.
              </p>
              <button className="mini-btn" onClick={() => { saveToken(''); setHasToken(false); setTokenInput(''); setPublishStatus(null); }}>
                Disconnect
              </button>
            </div>
          ) : (
            <div>
              <p className="hint" style={{ marginTop: 0 }}>
                To publish with one click, paste a GitHub token here once. Create a{' '}
                <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noreferrer" style={{ color: 'var(--burgundy)', fontWeight: 600 }}>
                  fine-grained personal access token
                </a>{' '}
                with <b>Repository access: only {REPO_NAME}</b> and <b>Permissions: Contents – Read and write</b>.
                It is stored only in this browser, on this device.
              </p>
              <div className="row">
                <input
                  type="password"
                  value={tokenInput}
                  placeholder="github_pat_…"
                  onChange={(e) => setTokenInput(e.target.value)}
                  style={{ maxWidth: 380, marginBottom: 0 }}
                />
                <button
                  className="mini-btn"
                  disabled={!tokenInput.trim()}
                  onClick={() => { saveToken(tokenInput); setHasToken(!!getToken()); setTokenInput(''); }}
                >
                  Save token
                </button>
              </div>
            </div>
          )}
        </div>

        {showJson && <textarea value={exported} readOnly spellCheck={false} />}

        {/* Site-wide settings, published like a puzzle */}
        <div className="field-card" style={{ marginTop: 22 }}>
          <h4><span>Site settings</span></h4>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontFamily: 'var(--font-ui)', fontSize: 14.5, cursor: 'pointer', marginTop: 4 }}>
            <input type="checkbox" checked={seasonal} onChange={(e) => setSeasonal(e.target.checked)} />
            Seasonal cat (Santa hat on the header cat + festive quotes)
          </label>
          <p className="hint">
            Applies to the whole app on every device. Publish to switch it on or off - handy for Christmas,
            Halloween, birthdays and other occasions.
          </p>
          {hasToken ? (
            <button className="mini-btn" onClick={doPublishSettings} disabled={publishingSettings}>
              {publishingSettings ? 'Publishing…' : 'Publish settings'}
            </button>
          ) : (
            <p className="hint">Connect GitHub below to publish settings with one click.</p>
          )}
          {settingsStatus && (
            <p className="hint" style={{ color: settingsStatus.startsWith('Published') ? 'var(--good)' : 'var(--bad)', fontWeight: 600 }}>
              {settingsStatus}
            </p>
          )}
        </div>

        {downloaded && (
          <div className="field-card" style={{ borderColor: 'var(--good)' }}>
            <b style={{ color: 'var(--good)', fontFamily: 'var(--font-ui)' }}>Downloaded – two more steps:</b>
            <ol style={{ lineHeight: 1.7, fontFamily: 'var(--font-ui)', fontSize: 14.5 }}>
              <li>
                Open the{' '}
                <a href={uploadUrl} target="_blank" rel="noreferrer" style={{ color: 'var(--burgundy)', fontWeight: 600 }}>
                  upload page on GitHub
                </a>{' '}
                (it opens the right folder: content/daily/{game}/).
              </li>
              <li>
                Drag in the downloaded file. If GitHub asks for a name, use <code>{dateKey}.json</code>, then commit.
                The puzzle appears in the app on next launch.
              </li>
            </ol>
          </div>
        )}
      </div>
    </>
  );
}
