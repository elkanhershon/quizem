import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import type { GameId, GameMeta } from '../types';
import { HEADER_IMAGE } from '../cats/catImages';
import { SEASONAL_HEADER_IMAGE } from '../cats/seasonal';
import { HEADER_BLINK_IMAGE, SEASONAL_HEADER_BLINK_IMAGE } from '../cats/blinkImages';
import { QUOTES, SEASONAL_QUOTES } from '../cats/quotes';
import { resultLine } from '../cats/resultLines';
import { useSeasonal } from '../lib/useSeasonal';
import { Cat } from './Cats';
import { Snowfall } from './Snowfall';
import { hasUsedHint, hintPenalty, markHintUsed } from '../lib/storage';
import { playMeow } from '../lib/sounds';

// Cooper Black advance widths in em units, measured from Cooper-Black.otf
// (scripts/quote-metrics.cjs). Used to size the phone callout font per quote:
// the quote's longest word must fit the narrow callout, whatever it says.
const CHAR_W: Record<string, number> = {"0":0.512,"1":0.3985,"2":0.512,"3":0.658,"4":0.597,"5":0.456,"6":0.513,"7":0.512,"8":0.6105,"9":0.513," ":0.228,"!":0.2845,"\"":0.399,"#":0.5815,"$":0.613,"%":0.79,"&":0.854,"'":0.2845,"(":0.35,")":0.35,"*":0.54,"+":0.611,",":0.2845,"-":0.2845,".":0.2845,"/":0.35,":":0.2845,";":0.2845,"<":0.5125,"=":0.562,">":0.5125,"?":0.3985,"@":0.759,"A":0.857,"B":0.7435,"C":0.738,"D":0.8455,"E":0.703,"F":0.6555,"G":0.821,"H":0.799,"I":0.418,"J":0.632,"K":0.86,"L":0.628,"M":0.9235,"N":0.85,"O":0.809,"P":0.705,"Q":0.809,"R":0.8075,"S":0.6365,"T":0.6925,"U":0.836,"V":0.813,"W":1.182,"X":0.798,"Y":0.7635,"Z":0.695,"[":0.37,"\\":0.35,"]":0.37,"^":0.4915,"_":0.512,"`":0.2235,"a":0.593,"b":0.667,"c":0.5435,"d":0.673,"e":0.545,"f":0.4265,"g":0.577,"h":0.686,"i":0.3635,"j":0.3935,"k":0.7775,"l":0.38,"m":1.021,"n":0.686,"o":0.6025,"p":0.678,"q":0.668,"r":0.5665,"s":0.482,"t":0.472,"u":0.666,"v":0.611,"w":0.9605,"x":0.6145,"y":0.6255,"z":0.533,"{":0.375,"|":0.214,"}":0.375,"~":0.501};

function longestWordEm(quote: string): number {
  let best = 0;
  for (const w of quote.split(/\s+/)) {
    let s = 0;
    for (const ch of w) s += CHAR_W[ch] ?? 0.6;
    if (s > best) best = s;
  }
  return best;
}

// Phone callout: 70px wide with 58px of text width; keep a 1px safety margin.
const PHONE_TEXT_W = 57;
const SIZE_LADDER = [9, 8.5, 8, 7.5, 7, 6.5];
function phoneQuoteSize(quote: string): number {
  const lenCap = quote.length > 60 ? 7.5 : quote.length > 40 ? 8 : quote.length > 24 ? 8.5 : 9;
  const fit = SIZE_LADDER.find((s) => longestWordEm(quote) * s <= PHONE_TEXT_W) ?? 6.5;
  return Math.min(lenCap, fit);
}

function shuffled<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Module-level quote queue: each page view, app open or cat tap draws the next
// quote - never on a timer. In holiday mode the festive deck plays through
// first, then the original set takes over and cycles forever; in normal mode
// the original set cycles alone. Switching mode rebuilds the queue.
let quoteQueue: string[] = [];
let quoteMode: boolean | null = null;

function nextQuote(seasonal: boolean): string {
  if (quoteMode !== seasonal) {
    quoteMode = seasonal;
    quoteQueue = seasonal ? [...shuffled(SEASONAL_QUOTES), ...shuffled(QUOTES)] : shuffled(QUOTES);
  }
  if (quoteQueue.length === 0) quoteQueue = shuffled(QUOTES); // original set cycles forever
  return quoteQueue.shift()!;
}

export const SETTINGS_EVENT = 'quizem:settings';

export function Masthead({ dateLine, showBack, onBack }: { dateLine?: string; showBack?: boolean; onBack?: () => void }) {
  const seasonal = useSeasonal();
  const [quote, setQuote] = useState(() => nextQuote(false));
  const [tapCount, setTapCount] = useState(0);
  const [blinking, setBlinking] = useState(false);
  const blinkTimer = useRef<number | undefined>(undefined);
  const [twitch, setTwitch] = useState(false);
  const [hearts, setHearts] = useState<{ id: number; x: number }[]>([]);

  // Re-pick the quote only when holiday mode actually changes.
  const prevSeasonal = useRef(seasonal);
  useEffect(() => {
    if (prevSeasonal.current !== seasonal) {
      prevSeasonal.current = seasonal;
      setQuote(nextQuote(seasonal));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seasonal]);

  // Idle blink: every few seconds the cat shuts its eyes for a moment. The
  // blink cross-fades to the eyes-shut artwork (scripts/make-blink-headers.mjs)
  // instead of overlaying CSS shapes, so it looks the same in every browser.
  useEffect(() => {
    let outer: number | undefined;
    let inner: number | undefined;
    const schedule = () => {
      outer = window.setTimeout(() => {
        setBlinking(true);
        inner = window.setTimeout(() => setBlinking(false), 180);
        schedule();
      }, 4000 + Math.random() * 5000);
    };
    schedule();
    return () => {
      window.clearTimeout(outer);
      window.clearTimeout(inner);
    };
  }, []);

  // Tapping the cat: new quote, a blink, an ear twitch, a meow - and every
  // third tap releases hearts. The tenth tap reveals a secret.
  const onCatTap = () => {
    const n = tapCount + 1;
    setTapCount(n);
    setQuote(n === 10 ? 'You found me!' : nextQuote(seasonal));
    setBlinking(true);
    window.clearTimeout(blinkTimer.current);
    blinkTimer.current = window.setTimeout(() => setBlinking(false), 260);
    setTwitch(true);
    setTimeout(() => setTwitch(false), 450);
    playMeow();
    if (n % 3 === 0) {
      const id = Date.now() + Math.random();
      setHearts((h) => [...h, { id, x: 15 + Math.random() * 55 }]);
      setTimeout(() => setHearts((h) => h.filter((x) => x.id !== id)), 1300);
    }
  };

  const lenClass = quote.length > 60 ? ' len-xl' : quote.length > 40 ? ' len-l' : quote.length > 24 ? ' len-m' : '';
  return (
    <header className={'masthead' + (seasonal ? ' seasonal' : '')}>
      {seasonal && <Snowfall />}
      <div className="masthead-row">
        <span className="masthead-spacer" />
        {showBack && (
          <button className="back-link" onClick={onBack} aria-label="Back to all games" title="All games">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M14.5 4.5 L7 12 L14.5 19.5" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M7.5 12 H20" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" />
            </svg>
          </button>
        )}
        <div className="wordmark">
          <div className="logo-cat-wrap">
            <span className="logo-bubble-slot">
              <span
                className={'meow-bubble' + lenClass}
                style={{ '--qsize': `${phoneQuoteSize(quote)}px` } as CSSProperties}
              >{quote}</span>
            </span>
            <span className="logo-img-box">
              <span className="logo-img-inner">
              <img
                className={'masthead-img' + (twitch ? ' twitch' : '')}
                src={seasonal ? SEASONAL_HEADER_IMAGE : HEADER_IMAGE}
                alt="Quiz'Em – Quizzes for Em."
                draggable={false}
                onClick={onCatTap}
                title="Meow!"
              />
              <img
                className={'masthead-img masthead-img-blink' + (twitch ? ' twitch' : '')}
                src={seasonal ? SEASONAL_HEADER_BLINK_IMAGE : HEADER_BLINK_IMAGE}
                alt=""
                aria-hidden="true"
                draggable={false}
                onClick={onCatTap}
                title="Meow!"
                style={{ opacity: blinking ? 1 : 0 }}
              />
              {hearts.map((h) => (
                <span key={h.id} className="cat-heart" style={{ left: `${h.x}%` }}>♥</span>
              ))}
              </span>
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

/** Settings button for the bottom of each page (in the normal flow, not
 *  floating). Dispatches SETTINGS_EVENT, which the App listens for. */
export function SettingsFooter() {
  return (
    <div className="settings-footer">
      <button
        className="btn ghost settings-footer-btn"
        onClick={() => window.dispatchEvent(new Event(SETTINGS_EVENT))}
        aria-label="Settings"
        title="Settings"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" className="settings-footer-icon">
          <path
            fill="currentColor"
            d="M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58c.18-.14.23-.41.12-.61l-1.92-3.32c-.12-.22-.37-.29-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54c-.04-.24-.24-.41-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58c-.18.14-.23.41-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z"
          />
        </svg>
        Settings
      </button>
    </div>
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

/** One hint per game per day. Using it costs a slice of the day's max score
 *  (applied centrally in saveResult). onHint applies the game-specific help. */
export function HintButton({ game, dateKey, maxScore, onHint }: {
  game: GameId; dateKey: string; maxScore: number; onHint: () => void;
}) {
  const [used, setUsed] = useState(() => hasUsedHint(game, dateKey));
  const penalty = hintPenalty(maxScore);
  if (used) {
    return (
      <p style={{ textAlign: 'center', fontStyle: 'italic', fontSize: 13, color: 'var(--ink-soft)', margin: '10px 0 0' }}>
        Hint used today (−{penalty} pts)
      </p>
    );
  }
  return (
    <div style={{ textAlign: 'center', marginTop: 10 }}>
      <button
        className="btn ghost"
        style={{ fontSize: 13, padding: '6px 16px' }}
        onClick={() => { playMeow(); markHintUsed(game, dateKey); setUsed(true); onHint(); }}
      >
        Hint (−{penalty} pts)
      </button>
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
  const says = useMemo(() => resultLine(meta.id), [meta.id]);
  return (
    <div className="result-card">
      <Cat pose={pose} size={96} anim={anim} className="result-cat" />
      <p className="result-cat-says">{says}</p>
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
