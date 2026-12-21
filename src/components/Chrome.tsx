import type { ReactNode } from 'react';
import type { GameMeta } from '../types';
import { HEADER_IMAGE, HEADER_EYES } from '../cats/catImages';
import { Cat } from './Cats';

export function Masthead({ dateLine, showBack, onBack }: { dateLine?: string; showBack?: boolean; onBack?: () => void }) {
  return (
    <header className="masthead">
      <div className="masthead-row">
        {showBack ? (
          <button className="back-link" onClick={onBack}>← All games</button>
        ) : <span className="masthead-spacer" />}
        <div className="wordmark">
          <div className="logo-cat-wrap">
            <span className="logo-img-box">
              <img
                className="masthead-img"
                src={HEADER_IMAGE}
                alt="Quiz'Em – Quizzes for Em."
                draggable={false}
              />
              {HEADER_EYES.map((e, i) => (
                <span
                  key={i}
                  className="eyelid"
                  style={{
                    left: `${e.x}%`,
                    top: `${e.y}%`,
                    width: `${e.rx * 2}%`,
                    height: `${e.ry * 2}%`,
                    animationDelay: `${i * 0.08}s`,
                  }}
                />
              ))}
              <span className="meow-bubble">meow!</span>
            </span>
          </div>
          {dateLine && <p className="dateline">{dateLine}</p>}
        </div>
        <span className="masthead-spacer" />
      </div>
      <hr className="rule-thin" />
    </header>
  );
}

export function GameShell({ meta, children }: { meta: GameMeta; children: ReactNode }) {
  return (
    <div className="game">
      <h2 className="game-title">{meta.name}</h2>
      <p className="game-byline">{meta.byline}</p>
      <hr className="game-rule" />
      {children}
    </div>
  );
}

export function ResultCard({ meta, verdict, score, maxScore, sub, children }: {
  meta: GameMeta; verdict: string; score: number; maxScore: number; sub?: string; children?: ReactNode;
}) {
  // The cat reacts to the score: sitting pretty, loafing, or flat on its back.
  const ratio = maxScore > 0 ? score / maxScore : 0;
  const pose = ratio >= 0.7 ? 'sitFront' : ratio >= 0.4 ? 'loaf' : 'bellyUp';
  const anim = ratio >= 0.7 ? 'bob' : ratio >= 0.4 ? 'sway' : 'flop';
  return (
    <div className="result-card">
      <Cat pose={pose} size={96} anim={anim} className="result-cat" />
      <p className="result-verdict">{verdict}</p>
      <p className="result-score">{score}<span className="of"> / {maxScore}</span></p>
      {sub && <p className="result-sub">{sub}</p>}
      {children}
    </div>
  );
}

export function StatChips({ chips }: { chips: { num: string | number; lbl: string }[] }) {
  return (
    <div className="stat-chips">
      {chips.map((c) => (
        <div className="stat-chip" key={c.lbl}>
          <div className="num">{c.num}</div>
          <div className="lbl">{c.lbl}</div>
        </div>
      ))}
    </div>
  );
}
