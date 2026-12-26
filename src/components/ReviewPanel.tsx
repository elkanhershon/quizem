import type { ReviewDoc } from '../types';

// Answer review for a finished game. Shown on result screens (collapsible,
// via ReviewPanel) and inside each archive row (expanded, via ReviewBody).

export function ReviewBody({ doc }: { doc: ReviewDoc }) {
  if (doc.kind === 'questions') {
    return (
      <div>
        {doc.items.map((it, i) => (
          <div className="review-item" key={i}>
            <p className="review-q">{i + 1}. {it.q}</p>
            <p className="review-a">
              {it.correct ? <span className="ok">✓ </span> : <span className="no">✗ </span>}
              <b>{it.answer}</b>
              {it.given && !it.correct && <span className="review-given"> · you answered “{it.given}”</span>}
            </p>
          </div>
        ))}
      </div>
    );
  }

  if (doc.kind === 'wall') {
    return (
      <div>
        {doc.groups.map((g, i) => (
          <div className="review-item" key={i}>
            <p className="review-q"><b>{g.theme}</b></p>
            <p className="review-a">{g.words.join(' · ')}</p>
          </div>
        ))}
        <p className="review-note">You solved {doc.solvedByPlayer} of {doc.groups.length} groups yourself.</p>
      </div>
    );
  }

  if (doc.kind === 'matrix') {
    return (
      <table className="review-table">
        <thead>
          <tr><th /><>{doc.cols.map((c, i) => <th key={i}>{c}</th>)}</></tr>
        </thead>
        <tbody>
          {doc.rows.map((r, ri) => (
            <tr key={ri}>
              <th>{r}</th>
              {doc.cells[ri].map((cell, ci) => (
                <td key={ci} className={cell.status === 'miss' ? 'review-miss' : undefined}>
                  {cell.title}
                  {cell.status === 'miss' && <div className="review-given">you: {cell.given || '–'}</div>}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    );
  }

  if (doc.kind === 'country') {
    return (
      <div>
        <p className="review-q"><b>The country was {doc.country}.</b></p>
        <ol className="review-clues">
          {doc.clues.map((c, i) => <li key={i}>{c}</li>)}
        </ol>
        {doc.given.length > 0 && <p className="review-note">Your guesses: {doc.given.join(', ')}</p>}
      </div>
    );
  }

  if (doc.kind === 'cast') {
    return (
      <div>
        {doc.items.map((it, i) => (
          <div className="review-item" key={i}>
            <p className="review-q"><b>{it.film}</b> ({it.year})</p>
            <p className="review-a">Cast includes: {it.cast.join(', ')}</p>
            {it.named && <p className="review-given">You named: {it.named}</p>}
          </div>
        ))}
      </div>
    );
  }

  if (doc.kind === 'verse') {
    return (
      <div>
        {doc.items.map((it, i) => {
          const [before, after] = it.passage.split(/_{2,}/);
          return (
            <div className="review-item" key={i}>
              <p className="review-q">{before}<b>{it.answer}</b>{after}</p>
              <p className="review-a">By {it.poet}{it.work ? ` – ${it.work}` : ''}</p>
              {(it.lineGiven || it.poetGiven) && (
                <p className="review-given">You – line: {it.lineGiven || '–'} · poet: {it.poetGiven || '–'}</p>
              )}
            </div>
          );
        })}
      </div>
    );
  }

  // pointless (Name'Em)
  return (
    <div>
      {doc.rounds.map((r, i) => (
        <div className="review-item" key={i}>
          <p className="review-q"><b>Round {i + 1}: {r.category}</b></p>
          {r.prompt && <p className="review-given">{r.prompt}</p>}
          <p className="review-a">Board: {r.board.map((b) => `${b.answer} (${b.points})`).join(', ')}</p>
          {r.given.length > 0 && (
            <p className="review-given">
              You: {r.given.map((g) => `${g.answer}${g.incorrect ? ' (incorrect)' : ` (${g.points})`}`).join(', ')}
            </p>
          )}
        </div>
      ))}
    </div>
  );
}

/** Collapsible review panel for result screens. */
export function ReviewPanel({ doc }: { doc: ReviewDoc }) {
  return (
    <details className="review-panel">
      <summary>Answers &amp; review</summary>
      <div className="review-body"><ReviewBody doc={doc} /></div>
    </details>
  );
}
