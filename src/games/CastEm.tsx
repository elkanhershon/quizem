import { useEffect, useRef, useState } from 'react';
import type { GameMeta, GameResult } from '../types';
import { GameShell, HintButton, ResultCard } from '../components/Chrome';
import { ReviewPanel } from '../components/ReviewPanel';
import { answerMatches, dailyRotation } from '../lib/dates';
import { saveResult } from '../lib/storage';
import bank from '../../content/banks/castem.json';
import { useOverride } from '../lib/content';

// Cast'Em v2 – Vulture Castmaster style: one film, name one actor.
// Points decay from 200 to 100 over a 10-second window; after the window
// each correct guess is worth a flat 100. Pass moves to the next film.

const FILMS_PER_DAY = 5;
const WINDOW_SECONDS = 10;

interface Film { title: string; year: number; cast: string[] }
interface CastPuzzle { films: Film[] }

function pointsFor(elapsedMs: number): number {
  const elapsed = elapsedMs / 1000;
  if (elapsed >= WINDOW_SECONDS) return 100;
  return Math.max(100, Math.round(200 - (elapsed / WINDOW_SECONDS) * 100));
}

const isValidFilm = (f: any): f is Film =>
  f && typeof f.title === 'string' && f.title.trim() && Array.isArray(f.cast) && f.cast.length > 0;

export function CastEm({ meta, dateKey, onFinish, result }: {
  meta: GameMeta; dateKey: string; onFinish: () => void; result: GameResult | null;
}) {
  const [films, setFilms] = useState<Film[] | null>(null);
  const [idx, setIdx] = useState(0);
  const [typed, setTyped] = useState('');
  const [feedback, setFeedback] = useState<{ text: string; good: boolean } | null>(null);
  const [score, setScore] = useState(0);
  const [elapsed, setElapsed] = useState(0); // ms since film shown
  const [solved, setSolved] = useState(false);
  const [hintText, setHintText] = useState<string | null>(null);
  const startRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const namedRef = useRef<Record<number, string>>({});

  useEffect(() => {
    let live = true;
    (async () => {
      const ov = await useOverride<CastPuzzle>('castem', dateKey);
      if (!live) return;
      const ovFilms = (ov?.films || []).filter(isValidFilm).slice(0, FILMS_PER_DAY);
      if (ovFilms.length) {
        setFilms(ovFilms);
      } else {
        const picks = dailyRotation(bank as unknown as Film[], FILMS_PER_DAY, dateKey).filter(isValidFilm);
        setFilms(picks);
      }
    })();
    return () => { live = false; };
  }, [dateKey]);

  // timer for the current film
  useEffect(() => {
    if (!films || solved) return;
    startRef.current = Date.now();
    setElapsed(0);
    timerRef.current = setInterval(() => {
      setElapsed(Date.now() - startRef.current);
    }, 100);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [idx, films, solved]);

  if (result) {
    const pct = result.maxScore ? result.score / result.maxScore : 0;
    const verdict = pct >= 0.9 ? 'Casting director material.' : pct >= 0.7 ? 'You know your screen legends.' : pct >= 0.5 ? 'A solid opening weekend.' : pct > 0 ? 'The usher shows you to your seat.' : 'Intermission, permanently.';
    return (
      <GameShell meta={meta}>
        <ResultCard meta={meta} verdict={verdict} score={result.score} maxScore={result.maxScore}
          sub="200 points for a lightning-fast name, 100 minimum – the clock is always running." />
        {result.review && <ReviewPanel doc={result.review} />}
      </GameShell>
    );
  }
  if (!films) return <GameShell meta={meta}><p>Loading…</p></GameShell>;

  const MAX_SCORE = films.length * 200;
  const film = films[idx];
  const inWindow = elapsed < WINDOW_SECONDS * 1000;
  const potential = solved ? 0 : pointsFor(elapsed);

  const finishGame = (finalScore: number) => {
    saveResult(meta.id, { dateKey, score: finalScore, maxScore: MAX_SCORE, completedAt: Date.now(), won: finalScore >= MAX_SCORE * 0.6,
      review: { kind: 'cast', items: films.map((f, i) => ({ film: f.title, year: f.year, cast: f.cast, named: namedRef.current[i] })) } });
    onFinish();
  };

  const advance = (newScore: number) => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (idx + 1 >= films.length) {
      finishGame(newScore);
    } else {
      setScore(newScore);
      setIdx(idx + 1);
      setTyped('');
      setFeedback(null);
      setSolved(false);
      setElapsed(0);
    }
  };

  const submit = () => {
    const q = typed.trim();
    if (!q || solved) return;
    const hit = film.cast.find((c) => answerMatches(q, c));
    if (hit) {
      namedRef.current[idx] = hit;
      const pts = pointsFor(Date.now() - startRef.current);
      const newScore = score + pts;
      setSolved(true);
      setScore(newScore);
      setFeedback({ text: `+${pts} – ${hit} is in ${film.title}.`, good: true });
      setTimeout(() => advance(newScore), 1400);
    } else {
      setFeedback({ text: 'Not in this film – try again, or pass.', good: false });
      setTyped('');
    }
  };

  const pass = () => {
    setFeedback({ text: `Passed – one of the cast: ${film.cast[0]}.`, good: false });
    setSolved(true);
    setTimeout(() => advance(score), 1400);
  };

  return (
    <GameShell meta={meta}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <span className="progress-note">Film {idx + 1} of {films.length}</span>
        <span className="progress-note">Score {score}</span>
      </div>

      <div className="cast-film-card" style={{ marginTop: 14 }}>
        <h3 className="cast-film-title">{film.title}</h3>
        <p className="cast-film-year">{film.year}</p>
        <p className="cast-points-potential">
          <small>{solved ? '' : inWindow ? 'This guess is worth' : 'Timer ended – guesses now worth'}</small>
          {solved ? '' : potential}
        </p>
        {!solved && (
          <>
            <div className="timer-bar">
              <div
                className={'fill' + (inWindow && elapsed > WINDOW_SECONDS * 700 ? ' low' : '')}
                style={{ width: `${Math.max(0, 100 - (elapsed / (WINDOW_SECONDS * 1000)) * 100)}%` }}
              />
            </div>
            <div className={'timer-count' + (inWindow && elapsed > WINDOW_SECONDS * 700 ? ' low' : '')}>
              {inWindow ? `${Math.ceil((WINDOW_SECONDS * 1000 - elapsed) / 1000)}s` : 'timer ended – still worth 100'}
            </div>
          </>
        )}
      </div>

      {!solved ? (
        <div>
          <input
            className="text-input"
            placeholder="Name one actor from this film…"
            value={typed}
            autoFocus
            onChange={(e) => { setTyped(e.target.value); setFeedback(null); }}
            onKeyDown={(e) => { if (e.key === 'Enter') submit(); }}
          />
          {feedback && <p className={'cast-feedback ' + (feedback.good ? 'good' : 'bad')}>{feedback.text}</p>}
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginTop: 14 }}>
            <button className="btn" onClick={submit} disabled={!typed.trim()}>Submit name</button>
            <button className="btn ghost" onClick={pass}>Pass</button>
          </div>
          <HintButton
            game={meta.id}
            dateKey={dateKey}
            maxScore={films.length * 200}
            onHint={() => setHintText(`One cast member's name starts with \u201C${film.cast[0].trim()[0]}\u201D`)}
          />
          {hintText && (
            <p style={{ textAlign: 'center', fontStyle: 'italic', color: 'var(--burgundy)', fontSize: 14, margin: '8px 0 0' }}>{hintText}</p>
          )}
        </div>
      ) : (
        <p className={'cast-feedback ' + (feedback?.good ? 'good' : 'bad')}>{feedback?.text}</p>
      )}
    </GameShell>
  );
}
