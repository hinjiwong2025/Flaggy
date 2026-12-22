import { useState, useRef, useEffect } from "react";
import confetti from "canvas-confetti";
import { flagUrl, isCorrectGuess, pickRandomCountries } from "./countries.js";
import FlagBar from "./FlagBar.jsx";
import TimerWindow from "./TimerWindow.jsx";
import { formatTime } from "./formatTime.js";
import "../styles.css";

const FLASH_MS = 750; // how long the flag bar stays green/red after a guess
const RESTART_LOCK_MS = 500; // Enter can't start a new game until this long after the last guess

const ROUND_OPTIONS = [5, 10, 15, 20, 25, 30, 50];
const DEFAULT_ROUNDS = 5;
const MAX_ROUNDS = ROUND_OPTIONS[ROUND_OPTIONS.length - 1];
const HINT_TRIGGERS = ["idk", "?"];
const TIMER_TICK_MS = 100; // how often the on-screen timer refreshes
const CONFETTI_THRESHOLD = 0.95; // celebrate when at least this fraction is correct

// Fire a short burst of confetti from both bottom corners.
function fireConfetti() {
  const base = { particleCount: 60, spread: 70, startVelocity: 55, ticks: 220 };
  confetti({ ...base, angle: 60, origin: { x: 0, y: 0.9 } });
  confetti({ ...base, angle: 120, origin: { x: 1, y: 0.9 } });
}

export default function App() {
  // A pool of distinct flags for the current game. We take the largest
  // possible count up front and slice it to the chosen round count, so
  // changing the selector never reshuffles the flag already on screen.
  const [pool, setPool] = useState(() => pickRandomCountries(MAX_ROUNDS));

  const [rounds, setRounds] = useState(DEFAULT_ROUNDS);
  const [timerEnabled, setTimerEnabled] = useState(false); // off by default
  const [current, setCurrent] = useState(0); // index into the active flags
  const [guess, setGuess] = useState("");
  const [results, setResults] = useState([]); // { round, country, correct, guess, time }
  const inputRef = useRef(null);
  const [correctGuessCounter, setCorrectGuessCounter] = useState(0);
  const [showHint, setShowHint] = useState(false); // hint for the current round
  const [flash, setFlash] = useState(null); // null | "correct" | "wrong"
  const flashTimer = useRef(null);

  // Game timer (all performance.now() timestamps, null = not reached yet).
  // gameStart: first keystroke of the game. lastMark: when the previous
  // answer was submitted, used for per-guess times. gameEnd: last answer.
  const [gameStart, setGameStart] = useState(null);
  const [lastMark, setLastMark] = useState(null);
  const [gameEnd, setGameEnd] = useState(null);
  const [now, setNow] = useState(() => performance.now()); // ticks the live display

  const flags = pool.slice(0, rounds);
  // Settings are editable only before the first answer is submitted.
  const settingsLocked = results.length > 0;
  const gameOver = current >= flags.length;
  const country = gameOver ? null : flags[current];
  const timerRunning = timerEnabled && gameStart !== null && gameEnd === null;

  // Clear any pending flash timer if the component unmounts.
  useEffect(() => () => clearTimeout(flashTimer.current), []);

  // Tick the live timer display while the game timer is running.
  useEffect(() => {
    if (!timerRunning) return;
    const id = setInterval(() => setNow(performance.now()), TIMER_TICK_MS);
    return () => clearInterval(id);
  }, [timerRunning]);

  // On the results screen, Enter starts a new game, but only after a short
  // delay so the Enter that submitted the last guess can't skip the results.
  useEffect(() => {
    if (!gameOver) return;
    let armed = false;
    const armTimer = setTimeout(() => {
      armed = true;
    }, RESTART_LOCK_MS);
    function onKeyDown(e) {
      // Ignore auto-repeat so holding Enter down can't restart either.
      if (armed && e.key === "Enter" && !e.repeat) newGame();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => {
      clearTimeout(armTimer);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [gameOver]);

  // Celebrate a game finished with at least 95% correct.
  const aced = gameOver && correctGuessCounter / rounds >= CONFETTI_THRESHOLD;
  useEffect(() => {
    if (aced) fireConfetti();
  }, [aced]);

  function triggerFlash(type) {
    // Restart the timer so quick consecutive guesses each get a full 0.75s.
    clearTimeout(flashTimer.current);
    setFlash(type);
    flashTimer.current = setTimeout(() => setFlash(null), FLASH_MS);
  }

  function resetTimer() {
    setGameStart(null);
    setLastMark(null);
    setGameEnd(null);
  }

  // Start a fresh game, keeping the player's rounds and timer settings.
  function newGame() {
    setPool(pickRandomCountries(MAX_ROUNDS));
    setCurrent(0);
    setGuess("");
    setResults([]);
    setCorrectGuessCounter(0);
    setShowHint(false);
    resetTimer();
  }

  function handleGuessChange(e) {
    setGuess(e.target.value);
    // The game timer starts on the first keystroke of the game.
    if (timerEnabled && gameStart === null) {
      const t = performance.now();
      setGameStart(t);
      setLastMark(t);
      setNow(t);
    }
  }

  function toggleTimer() {
    if (settingsLocked) return;
    setTimerEnabled((on) => !on);
    resetTimer(); // never carry a half-measured time across the switch
  }

  function submitGuess() {
    if (gameOver) return;
    const trimmed = guess.trim();
    if (!trimmed) return; // ignore empty submissions

    // "idk" or "?" asks for a hint instead of counting as a guess.
    // The timer keeps running: asking for a hint is part of the round.
    if (HINT_TRIGGERS.includes(trimmed.toLowerCase())) {
      setShowHint(true);
      setGuess("");
      return;
    }

    // Time for this guess: since the previous answer (or, for the first
    // round, since the first keystroke). These add up to the game total.
    const t = performance.now();
    const time = timerEnabled && lastMark !== null ? t - lastMark : null;
    if (timerEnabled && lastMark !== null) {
      setLastMark(t);
      if (current + 1 >= flags.length) setGameEnd(t); // last answer stops the clock
    }

    const correct = isCorrectGuess(trimmed, country);
    if (correct) {
      setCorrectGuessCounter((c) => c + 1);
    }
    triggerFlash(correct ? "correct" : "wrong");

    setResults((prev) => [
      ...prev,
      { round: current + 1, country, correct, guess: trimmed, time },
    ]);
    setGuess("");
    setShowHint(false); // hints don't carry over to the next round
    setCurrent((c) => c + 1);
  }

  function handleKeyDown(e) {
    if (e.key === "Enter") submitGuess();
  }

  let elapsed = 0;
  if (gameStart !== null) elapsed = (gameEnd ?? now) - gameStart;
  const totalTime = gameEnd !== null ? gameEnd - gameStart : null;

  return (
    <>
    <FlagBar flash={flash} />
    <TimerWindow
      enabled={timerEnabled}
      locked={settingsLocked}
      onToggle={toggleTimer}
      elapsedMs={elapsed}
    />
    <div className="app">
      <h1>Flag Guessing Game</h1>

      {!settingsLocked && (
        <div className="rounds-selector">
          <p className="round-label">Rounds per game</p>
          <div className="rounds-options">
            {ROUND_OPTIONS.map((n) => (
              <button
                key={n}
                type="button"
                className={`round-option ${n === rounds ? "selected" : ""}`}
                onClick={() => setRounds(n)}
              >
                {n}
              </button>
            ))}
          </div>
        </div>
      )}

      {!gameOver ? (
        <div className="round">
          <p className="round-label">
            Round {current + 1} of {flags.length}
          </p>
          <img
            className="flag-main"
            src={flagUrl(country.code)}
            alt="Flag to guess"
          />
          {showHint && (
            <p className="hint">Hint: {country.name.charAt(0).toUpperCase()}</p>
          )}
          <div className="guess-row">
            <input
              ref={inputRef}
              className="guess-input"
              type="text"
              placeholder="Enter country name"
              value={guess}
              onChange={handleGuessChange}
              onKeyDown={handleKeyDown}
              autoFocus
            />
            <button className="guess-button" onClick={submitGuess}>
              Enter
            </button>
          </div>
        </div>
      ) : (
        <div className="round game-over">
          <p className="round-label">
            Game over. Press Enter or refresh the page to play again.
          </p>
          <p className="score">
            You got {correctGuessCounter} out of {rounds} correct
          </p>
          {totalTime !== null && (
            <p className="total-time">Total time: {formatTime(totalTime)}</p>
          )}
        </div>
      )}

      <ResultsList results={results} />
    </div>
    </>
  );
}

function ResultsList({ results }) {
  if (results.length === 0) return null;
  return (
    <ul className="results">
      {results.map((r) => (
        <li
          key={r.round}
          className={`result ${r.correct ? "correct" : "wrong"}`}
        >
          <span className="result-round">{r.round}.</span>
          <img
            className="result-flag"
            src={flagUrl(r.country.code)}
            alt={`Flag for round ${r.round}`}
          />
          <span className="result-mark">{r.correct ? "✓" : "✗"}</span>
          <span className="result-answer">
            {r.correct ? r.country.name : `${r.guess} → ${r.country.name}`}
          </span>
          {r.time !== null && (
            <span className="result-time">{formatTime(r.time)}</span>
          )}
        </li>
      ))}
    </ul>
  );
}
