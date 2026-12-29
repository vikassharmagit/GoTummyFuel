import { useEffect, useRef, useState } from 'react';
import './WaitingGame.css';

const ROUND_SECONDS = 15;

function nextPosition() {
  return {
    left: 8 + Math.random() * 76,
    top: 12 + Math.random() * 68,
  };
}

export default function WaitingGame() {
  const [open, setOpen] = useState(false);
  const [running, setRunning] = useState(false);
  const [hasPlayed, setHasPlayed] = useState(false);
  const [timeLeft, setTimeLeft] = useState(ROUND_SECONDS);
  const [score, setScore] = useState(0);
  const [position, setPosition] = useState({ left: 46, top: 38 });
  const endAt = useRef(0);

  useEffect(() => {
    if (!running) return undefined;

    const timer = window.setInterval(() => {
      const remaining = Math.max(0, Math.ceil((endAt.current - Date.now()) / 1000));
      setTimeLeft(remaining);
      if (remaining === 0) setRunning(false);
    }, 100);

    return () => window.clearInterval(timer);
  }, [running]);

  const startRound = () => {
    setScore(0);
    setTimeLeft(ROUND_SECONDS);
    setPosition({ left: 46, top: 38 });
    setHasPlayed(true);
    endAt.current = Date.now() + ROUND_SECONDS * 1000;
    setRunning(true);
  };

  return (
    <section className={`waiting-game ${open ? 'is-open' : ''}`} aria-label="Cafe waiting game">
      <div className="waiting-game-prompt">
        <div>
          <p className="waiting-game-eyebrow">A little fun while you wait</p>
          <h2>Catch the cup</h2>
          <p className="waiting-game-description">Tap the moving cup as many times as you can in 15 seconds.</p>
        </div>
        <button
          className="waiting-game-toggle"
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((current) => !current)}
        >
          {open ? 'Close game' : 'Play now'}
        </button>
      </div>

      {open && (
        <div className="waiting-game-play-area">
          <div className="waiting-game-scoreboard" aria-live="polite">
            <p><span>Time</span><strong>{timeLeft}s</strong></p>
            <p><span>Score</span><strong>{score}</strong></p>
          </div>
          <div className="waiting-game-stage" aria-label="Tap the cup target to score points">
            {running ? (
              <button
                className="waiting-game-target"
                type="button"
                aria-label="Tap the moving cup"
                style={{ left: `${position.left}%`, top: `${position.top}%` }}
                onClick={() => {
                  setScore((current) => current + 1);
                  setPosition(nextPosition());
                }}
              >
                ☕
              </button>
            ) : (
              <div className="waiting-game-message">
                <p>{hasPlayed ? `Nice one! You scored ${score}.` : 'Ready when you are.'}</p>
                <button className="waiting-game-start" type="button" onClick={startRound}>
                  {hasPlayed ? 'Play again' : 'Start 15-second round'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
