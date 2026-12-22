import { useState, useRef, useEffect } from "react";
import { flagUrl, isCorrectGuess, pickRandomCountries } from "./countries.js";
import FlagBar from "./FlagBar.jsx";
import "../styles.css";

const FLASH_MS = 750; // how long the flag bar stays green/red after a guess

const ROUND_OPTIONS = [5, 10, 15, 20, 25, 30, 50];
const DEFAULT_ROUNDS = 5;
const MAX_ROUNDS = ROUND_OPTIONS[ROUND_OPTIONS.length - 1];
const HINT_TRIGGERS = ["idk", "?"];
const TIMER_TICK_MS = 100; // how often the on-screen timer refreshes

// Format milliseconds as seconds with one decimal, e.g. 3400 -> "3.4s".
function formatTime(ms) {
  return `${(ms / 1000).toFixed(1)}s`;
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

  // Round timer: timerStart is when the player first typed this round
  // (null = not started). `now` ticks so the on-screen time updates.
  const [timerStart, setTimerStart] = useState(null);
  const [now, setNow] = useState(() => performance.now());

  const flags = pool.slice(0, rounds);
  // Settings are editable only before the first answer is submitted.
  const settingsVisible = results.length === 0;
  const gameOver = current >= flags.length;
  const country = gameOver ? null : flags[current];

  // Clear any pending flash timer if the component unmounts.
  useEffect(() => () => clearTimeout(flashTimer.current), []);

  // Tick the on-screen timer while a round's timer is running.
  useEffect(() => {
    if (timerStart === null) return;
    const id = setInterval(() => setNow(performance.now()), TIMER_TICK_MS);
    return () => clearInterval(id);
  }, [timerStart]);

  // On the results screen, pressing Enter starts a new game.
  useEffect(() => {
    if (!gameOver) return;
    function onKeyDown(e) {
      // Ignore held-down Enter so the key that submitted the last answer
      // can't immediately skip past the results.
      if (e.key === "Enter" && !e.repeat) newGame();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [gameOver]);

  function triggerFlash(type) {
    // Restart the timer so quick consecutive guesses each get a full 0.75s.
    clearTimeout(flashTimer.current);
    setFlash(type);
    flashTimer.current = setTimeout(() => setFlash(null), FLASH_MS);
  }

  // Start a fresh game, keeping the player's rounds and timer settings.
  function newGame() {
    setPool(pickRandomCountries(MAX_ROUNDS));
    setCurrent(0);
    setGuess("");
    setResults([]);
    setCorrectGuessCounter(0);
    setShowHint(false);
    setTimerStart(null);
  }

  function handleGuessChange(e) {
    setGuess(e.target.value);
    // The round timer starts on the first keystroke of the round.
    if (timerEnabled && timerStart === null) {
      const t = performance.now();
      setTimerStart(t);
      setNow(t);
    }
  }

  function toggleTimer() {
    setTimerEnabled((on) => !on);
    setTimerStart(null); // never carry a half-measured time across the switch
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

    // Stop the timer: the result is out.
    const time =
      timerEnabled && timerStart !== null ? performance.now() - timerStart : null;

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
    setTimerStart(null); // next round's timer starts on its first keystroke
    setCurrent((c) => c + 1);
  }

  function handleKeyDown(e) {
    if (e.key === "Enter") submitGuess();
  }

  const elapsed = timerStart === null ? 0 : now - timerStart;

  return (
    <>
    <FlagBar flash={flash} />
    <div className="app">
      <h1>Flag Guessing Game</h1>

      {settingsVisible && (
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
          <div className="timer-setting">
            <span className="round-label">Timer</span>
            <button
              type="button"
              className={`round-option ${timerEnabled ? "selected" : ""}`}
              aria-pressed={timerEnabled}
              onClick={toggleTimer}
            >
              {timerEnabled ? "On" : "Off"}
            </button>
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
          {timerEnabled && (
            <p className={`timer ${timerStart === null ? "idle" : ""}`}>
              ⏱ {formatTime(elapsed)}
            </p>
          )}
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
