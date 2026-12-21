import type { ReactNode } from 'react';
import type { GameMeta } from '../types';
import { LogoLockup } from './Logo';

export function Masthead({ dateLine, showBack, onBack }: { dateLine?: string; showBack?: boolean; onBack?: () => void }) {
  return (
    <header className="masthead">
      <div className="masthead-row">
        {showBack ? (
          <button className="back-link" onClick={onBack}>← All games</button>
        ) : <span className="masthead-spacer" />}
        <LogoLockup dateLine={dateLine} />
        <span className="masthead-spacer" />
      </div>
    </header>
  );
}

export function GameShell({ meta, children }: { meta: GameMeta; children: ReactNode }) {
  return (
    <div className="game">
      <h2 className="game-title" style={{ color: meta.color }}>{meta.name}</h2>
      <p className="game-byline">{meta.byline}</p>
      <hr className="game-rule" />
      {children}
    </div>
  );
}

export function ResultCard({ meta, verdict, score, maxScore, sub, children }: {
  meta: GameMeta; verdict: string; score: number; maxScore: number; sub?: string; children?: ReactNode;
}) {
  return (
    <div className="result-card">
      <p className="result-verdict" style={{ color: meta.color }}>{verdict}</p>
      <p className="result-score">{score}<span style={{ fontSize: 22, color: 'var(--ink-soft)' }}> / {maxScore}</span></p>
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
