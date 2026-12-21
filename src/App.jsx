import { useState, useRef, useMemo, useEffect } from "react";
import { flagUrl, isCorrectGuess, pickRandomCountries } from "./countries.js";
import FlagBar from "./FlagBar.jsx";
import "../styles.css";

const FLASH_MS = 750; // how long the flag bar stays green/red after a guess

const ROUND_OPTIONS = [5, 10, 15, 20, 25, 30, 50];
const DEFAULT_ROUNDS = 5;
const MAX_ROUNDS = ROUND_OPTIONS[ROUND_OPTIONS.length - 1];
const HINT_TRIGGERS = ["idk", "?"];

export default function App() {
  // A fixed pool of distinct flags chosen once per page load. We take the
  // largest possible count up front and slice it to the chosen round count,
  // so changing the selector never reshuffles the flag already on screen.
  const pool = useMemo(() => pickRandomCountries(MAX_ROUNDS), []);

  const [rounds, setRounds] = useState(DEFAULT_ROUNDS);
  const [current, setCurrent] = useState(0); // index into the active flags
  const [guess, setGuess] = useState("");
  const [results, setResults] = useState([]); // { round, country, correct, guess }
  const inputRef = useRef(null);
  const [correctGuessCounter, setCorrectGuessCounter] = useState(0);
  const [showHint, setShowHint] = useState(false); // hint for the current round
  const [flash, setFlash] = useState(null); // null | "correct" | "wrong"
  const flashTimer = useRef(null);

  // Clear any pending flash timer if the component unmounts.
  useEffect(() => () => clearTimeout(flashTimer.current), []);

  function triggerFlash(type) {
    // Restart the timer so quick consecutive guesses each get a full 0.75s.
    clearTimeout(flashTimer.current);
    setFlash(type);
    flashTimer.current = setTimeout(() => setFlash(null), FLASH_MS);
  }

  const flags = pool.slice(0, rounds);
  // The selector is editable only before the first answer is submitted.
  const selectorVisible = results.length === 0;
  const gameOver = current >= flags.length;
  const country = gameOver ? null : flags[current];

  function submitGuess() {
    if (gameOver) return;
    const trimmed = guess.trim();
    if (!trimmed) return; // ignore empty submissions

    // "idk" or "?" asks for a hint instead of counting as a guess.
    if (HINT_TRIGGERS.includes(trimmed.toLowerCase())) {
      setShowHint(true);
      setGuess("");
      return;
    }

    const correct = isCorrectGuess(trimmed, country);
    if (correct) {
      setCorrectGuessCounter((c) => c + 1);
    }
    triggerFlash(correct ? "correct" : "wrong");

    setResults((prev) => [
      ...prev,
      { round: current + 1, country, correct, guess: trimmed },
    ]);
    setGuess("");
    setShowHint(false); // hints don't carry over to the next round
    setCurrent((c) => c + 1);
  }

  function handleKeyDown(e) {
    if (e.key === "Enter") submitGuess();
  }

  return (
    <>
    <FlagBar flash={flash} />
    <div className="app">
      <h1>Flag Guessing Game</h1>

      {selectorVisible && (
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
              onChange={(e) => setGuess(e.target.value)}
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
          <p className="round-label">Game over — refresh the page to play again.</p>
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
        </li>
      ))}
    </ul>
  );
}
