import { useState, useRef, useMemo } from "react";
import { flagUrl, isCorrectGuess, pickRandomCountries } from "./countries.js";
import "../styles.css";

const ROUNDS_PER_GAME = 5;

export default function App() {
  // The 5 flags for this game, chosen once per page load.
  const flags = useMemo(() => pickRandomCountries(ROUNDS_PER_GAME), []);

  const [current, setCurrent] = useState(0); // index into flags (0-based)
  const [guess, setGuess] = useState("");
  const [results, setResults] = useState([]); // { round, country, correct }
  const inputRef = useRef(null);

  const gameOver = current >= flags.length;
  const country = gameOver ? null : flags[current];

  function submitGuess() {
    if (gameOver) return;
    const trimmed = guess.trim();
    if (!trimmed) return; // ignore empty submissions

    const correct = isCorrectGuess(trimmed, country);
    setResults((prev) => [
      ...prev,
      { round: current + 1, country, correct, guess: trimmed },
    ]);
    setGuess("");
    setCurrent((c) => c + 1);
  }

  function handleKeyDown(e) {
    if (e.key === "Enter") submitGuess();
  }

  return (
    <div className="app">
      <h1>Flag Guessing Game</h1>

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
        </div>
      )}

      <ResultsList results={results} />
    </div>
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


