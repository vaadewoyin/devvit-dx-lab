import './index.css';
import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { cellCount, targetCount, type Round } from '../shared/api';

export function Game() {
  const [round, setRound] = useState<Round>();
  const [hidden, setHidden] = useState(false);
  const [selected, setSelected] = useState<number[]>([]);
  const [result, setResult] = useState<number>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    void fetch('/api/round')
      .then((response) => {
        if (!response.ok) throw Error();
        return response.json();
      })
      .then((data: Round) => {
        setRound(data);
        setResult(
          data.board?.history.find((entry) => entry.day === data.day)?.score
        );
      })
      .catch(() => setError('Could not load the grid. Reload to try again.'));
  }, []);

  useEffect(() => {
    if (!round || hidden) return;
    const timer = window.setTimeout(() => setHidden(true), 5000);
    return () => window.clearTimeout(timer);
  }, [round, hidden]);

  function toggle(cell: number) {
    setSelected((previous) => {
      if (previous.includes(cell))
        return previous.filter((value) => value !== cell);
      if (previous.length === targetCount) return previous;
      return [...previous, cell];
    });
  }
  async function submit() {
    if (!round) return;
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/score', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ day: round.day, cells: selected }),
      });
      const body = await response.json();
      if (!response.ok) {
        setError(body.message);
        return;
      }
      setResult(body.score);
      if (round.ranked) {
        try {
          const refreshed = await fetch('/api/round');
          if (!refreshed.ok) throw Error();
          const next: Round = await refreshed.json();
          if (next.day === round.day) setRound(next);
          else setError('A new UTC puzzle is ready. Reload to play.');
        } catch {
          setError('Score saved. Reload to refresh the standings.');
        }
      }
    } catch {
      setError('Could not check the score. Try again.');
    } finally {
      setBusy(false);
    }
  }
  let instruction = 'Memorize the five marked cells in five seconds.';
  if (hidden)
    instruction = `Reconstruct the pattern · ${selected.length} / ${targetCount} selected`;
  if (result !== undefined) instruction = `Score: ${result} / ${targetCount}`;

  return (
    <main>
      <h1>Daily Memory Grid</h1>
      {round && (
        <>
          <time dateTime={round.day}>{round.day} UTC</time>
          <p aria-live="polite">{instruction}</p>
          {result === undefined && (
            <div className="board" role="group" aria-label="Memory grid">
              {Array.from({ length: cellCount }, (_, cell) => {
                const marked = hidden
                  ? selected.includes(cell)
                  : round.targets.includes(cell);
                return (
                  <button
                    key={cell}
                    aria-label={`Cell ${cell + 1}`}
                    aria-pressed={marked}
                    disabled={!hidden || busy || result !== undefined}
                    onClick={() => toggle(cell)}
                  >
                    {marked ? '◆' : ''}
                  </button>
                );
              })}
            </div>
          )}
          {result === undefined && !hidden ? (
            <button onClick={() => setHidden(true)}>Hide pattern</button>
          ) : (
            result === undefined && (
              <button
                disabled={selected.length !== targetCount || busy}
                onClick={() => void submit()}
              >
                Check score
              </button>
            )
          )}
          {round.board && (
            <section aria-label="Standings">
              <h2>Daily leaders</h2>
              {round.board.leaders.length ? (
                <ol>
                  {round.board.leaders.map((entry) => (
                    <li key={entry.id}>
                      {entry.id} · {entry.score}/5
                    </li>
                  ))}
                </ol>
              ) : (
                <p>No scores yet.</p>
              )}
              {round.ranked && (
                <>
                  <h2>Your last seven days</h2>
                  {round.board.history.length ? (
                    <ul>
                      {round.board.history.map((entry) => (
                        <li key={entry.day}>
                          {entry.day} · {entry.score}/5
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p>No saved rounds yet.</p>
                  )}
                </>
              )}
            </section>
          )}
        </>
      )}
      {!round && !error && <p>Loading grid…</p>}
      {error && <p role="alert">{error}</p>}
    </main>
  );
}
createRoot(document.getElementById('root')!).render(<Game />);
