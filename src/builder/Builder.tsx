import { useMemo, useState } from 'react';
import type { GameId } from '../types';
import { Masthead } from '../components/Chrome';
import { GAMES } from '../games/registry';
import { REPO_OWNER, REPO_NAME, REPO_BRANCH } from '../lib/content';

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

const splitList = (s: string) => s.split(',').map((x) => x.trim()).filter(Boolean);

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
    questions: [...qs, { q: '', choices: ['', '', '', ''], answerIndex: 0 }]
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
        <Card key={i} title={`Question ${i + 1}`} onRemove={() => setData({ ...data, questions: qs.filter((_: any, j: number) => j !== i) })}>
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
              <Field label="Also accept (comma-separated)" value={(q.accept || []).join(', ')} onChange={(v) => update(i, { accept: splitList(v) })} />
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
        <Card key={i} title={`Passage ${i + 1}`} onRemove={() => setData({ ...data, passages: ps.filter((_: any, j: number) => j !== i) })}>
          <Field label="Passage – use ____ where the missing word goes" value={p.passage} onChange={(v) => update(i, { passage: v })}
            placeholder="Shall I compare thee to a ____ day?" />
          <Field label="Missing word(s)" value={p.answer} onChange={(v) => update(i, { answer: v })} />
          <Field label="Also accept (comma-separated)" value={(p.accept || []).join(', ')} onChange={(v) => update(i, { accept: splitList(v) })} />
          <Field label="Poet" value={p.poet} onChange={(v) => update(i, { poet: v })} />
          <Field label="Poet – also accept (comma-separated)" value={(p.poetAccept || []).join(', ')} onChange={(v) => update(i, { poetAccept: splitList(v) })} />
          <Field label="Work (optional)" value={p.work || ''} onChange={(v) => update(i, { work: v })} />
        </Card>
      ))}
      <button className="mini-btn" onClick={() => setData({ ...data, passages: [...ps, { passage: '', answer: '', accept: [], poet: '', poetAccept: [] }] })}>+ Add passage</button>
    </div>
  );
}

function CastEditor({ data, setData }: EditorProps) {
  const rounds = data.rounds || [];
  const update = (i: number, patch: any) => {
    const next = [...rounds];
    next[i] = { ...next[i], ...patch };
    setData({ ...data, rounds: next });
  };
  return (
    <div>
      <p className="hint">One round per film. List the true cast, then decoy actors who are NOT in the film. The app builds the name grid from these.</p>
      {rounds.map((r: any, i: number) => (
        <Card key={i} title={`Round ${i + 1}`} onRemove={() => setData({ ...data, rounds: rounds.filter((_: any, j: number) => j !== i) })}>
          <Field label="Film title" value={r.movie} onChange={(v) => update(i, { movie: v })} />
          <Field label="Year" value={String(r.year || '')} onChange={(v) => update(i, { year: v })} />
          <Field label="True cast (comma-separated actor names)" value={r.castText || ''}
            onChange={(v) => update(i, { castText: v })} />
          <Field label="Decoys – actors NOT in the film (comma-separated)" value={r.decoyText || ''}
            onChange={(v) => update(i, { decoyText: v })}
            hint="Aim for 6–10 decoys so the grid totals about 16 names." />
        </Card>
      ))}
      <button className="mini-btn" onClick={() => setData({ ...data, rounds: [...rounds, { movie: '', year: 2020, castText: '', decoyText: '' }] })}>+ Add round</button>
    </div>
  );
}

function FilmEditor({ data, setData }: EditorProps) {
  const setLabel = (side: 'rows' | 'cols', i: number, v: string) => {
    const arr = [...(data[side] || [])];
    arr[i] = { label: v };
    setData({ ...data, [side]: arr });
  };
  const setCell = (r: number, c: number, v: string) => {
    const answers = (data.answers || []).map((row: string[]) => [...row]);
    answers[r][c] = splitList(v);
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
              <input
                key={c}
                type="text"
                value={(data.answers?.[r]?.[c] || []).join(', ')}
                placeholder="Film title(s), comma-separated"
                onChange={(e) => setCell(r, c, e.target.value)}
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
      <p className="hint">Pointless-style: points estimate how many of 100 people would give each answer. Niche answers score low. Five rounds per day.</p>
      {rounds.map((r: any, i: number) => (
        <Card key={i} title={`Round ${i + 1}`} onRemove={() => setData({ ...data, rounds: rounds.filter((_: any, j: number) => j !== i) })}>
          <label>Round type</label>
          <select value={r.kind} onChange={(e) => {
            const kind = e.target.value;
            update(i, kind === 'grid'
              ? { kind, prompts: r.prompts || ['', '', '', '', '', '', '', ''], answers: r.answers?.length === 8 ? r.answers : Array.from({ length: 8 }, () => ({ answer: '', points: 50 })) }
              : { kind, prompt: r.prompt || '' });
          }} style={{ marginBottom: 10 }}>
            <option value="list">Name anything in this category</option>
            <option value="grid">Pick from eight prompts</option>
          </select>
          <Field label="Category" value={r.category} onChange={(v) => update(i, { category: v })} />
          {r.kind === 'list' ? (
            <Field label="Prompt (the specific question players answer)" value={r.prompt} onChange={(v) => update(i, { prompt: v })}
              placeholder="e.g. Anyone credited in three episodes or more of Stranger Things?" />
          ) : (
            <div>
              <label>The eight prompts</label>
              {(r.prompts || []).map((p: string, pi: number) => (
                <input key={pi} type="text" value={p} placeholder={`Prompt ${pi + 1}`} onChange={(e) => {
                  const prompts = [...r.prompts];
                  prompts[pi] = e.target.value;
                  update(i, { prompts });
                }} />
              ))}
            </div>
          )}
          <label>Answers and points {r.kind === 'grid' ? '(in the same order as the prompts)' : ''}</label>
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
          <button className="mini-btn" onClick={() => update(i, { answers: [...(r.answers || []), { answer: '', points: 50 }] })}>+ Add answer</button>
        </Card>
      ))}
      <button className="mini-btn" onClick={() => setData({ ...data, rounds: [...rounds, { kind: 'list', category: '', prompt: '', answers: [] }] })}>+ Add round</button>
    </div>
  );
}

/* ---------- templates ---------- */

const TEMPLATES: Record<GameId, any> = {
  speedem: { questions: [{ q: '', choices: ['', '', '', ''], answerIndex: 0 }] },
  connectem: { groups: [0, 1, 2, 3].map(() => ({ theme: '', words: ['', '', '', ''] })) },
  mapem: { country: '', clues: ['', '', '', '', ''] },
  castem: { rounds: [{ movie: '', year: 2020, castText: '', decoyText: '' }] },
  chartem: { questions: [{ q: '', choices: ['', '', '', ''], answerIndex: 0 }] },
  filmem: {
    rows: [{ label: '' }, { label: '' }, { label: '' }],
    cols: [{ label: '' }, { label: '' }, { label: '' }],
    answers: [[[], [], []], [[], [], []], [[], [], []]]
  },
  verseem: { passages: [{ passage: '', answer: '', accept: [], poet: '', poetAccept: [] }] },
  nameem: { rounds: [{ kind: 'list', category: '', prompt: '', answers: [{ answer: '', points: 50 }] }] },
  religem: { questions: [{ q: '', answer: '', accept: [] }] }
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
        <Card key={i} title={`Question ${i + 1}`} onRemove={() => setData({ ...data, questions: qs.filter((_: any, j: number) => j !== i) })}>
          <Field label="Question" value={q.q} onChange={(v) => update(i, { q: v })} />
          <Field label="Answer" value={q.answer || ''} onChange={(v) => update(i, { answer: v })} />
          <Field label="Also accept (comma-separated)" value={(q.accept || []).join(', ')} onChange={(v) => update(i, { accept: splitList(v) })} />
          <Field label="Note (optional)" value={q.note || ''} onChange={(v) => update(i, { note: v })} />
        </Card>
      ))}
      <button className="mini-btn" onClick={() => setData({ ...data, questions: [...qs, { q: '', answer: '', accept: [] }] })}>+ Add question</button>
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
      push(Array.isArray(data.questions) && data.questions.length >= 3, 'Add at least 3 questions');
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
      push(Array.isArray(data.questions) && data.questions.length >= 3, 'Add at least 3 questions');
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
      push((data.passages || []).length >= 1, 'Add at least one passage');
      (data.passages || []).forEach((p: any, i: number) => {
        push(/_{2,}/.test(p.passage || ''), `Passage ${i + 1}: include ____ for the blank`);
        push(!!p.answer?.trim() && !!p.poet?.trim(), `Passage ${i + 1}: needs the missing word and the poet`);
      });
      break;
    case 'castem':
      push((data.rounds || []).length >= 1, 'Add at least one round');
      (data.rounds || []).forEach((r: any, i: number) => {
        push(!!r.movie?.trim(), `Round ${i + 1}: film title is empty`);
        push(splitList(r.castText || '').length >= 3, `Round ${i + 1}: list at least 3 cast members`);
        push(splitList(r.castText || '').length + splitList(r.decoyText || '').length >= 8, `Round ${i + 1}: add decoys so the grid has 8+ names`);
      });
      break;
    case 'filmem':
      push((data.rows || []).every((r: any) => r.label?.trim()), 'All three row clues need text');
      push((data.cols || []).every((c: any) => c.label?.trim()), 'All three column clues need text');
      (data.answers || []).forEach((row: string[], r: number) =>
        row.forEach((cell, c) => push(!!((cell || []).length > 0 && cell[0]?.trim()), `Cell row ${r + 1}, column ${c + 1}: needs a film`)));
      break;
    case 'nameem':
      push((data.rounds || []).length >= 1, 'Add at least one round');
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
  const clone = JSON.parse(JSON.stringify(data));
  if (game === 'castem') {
    clone.rounds = (clone.rounds || []).map((r: any) => {
      const cast = splitList(r.castText || '');
      const decoys = splitList(r.decoyText || '');
      return {
        movie: r.movie,
        year: Number(r.year) || 0,
        cast,
        grid: [...cast, ...decoys]
      };
    });
  }
  return clone;
}

/* ---------- main builder ---------- */

export function Builder() {
  const [game, setGame] = useState<GameId>('connectem');
  const [dateKey, setDateKey] = useState(new Date().toISOString().slice(0, 10));
  const [data, setData] = useState<any>(() => JSON.parse(JSON.stringify(TEMPLATES.connectem)));
  const [errors, setErrors] = useState<string[] | null>(null);
  const [downloaded, setDownloaded] = useState(false);
  const [showJson, setShowJson] = useState(false);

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
    const errs = validate(game, cleanForExport(game, data));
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
          <button className="btn" onClick={doDownload}>Download {dateKey}.json</button>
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

        {showJson && <textarea value={exported} readOnly spellCheck={false} />}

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
