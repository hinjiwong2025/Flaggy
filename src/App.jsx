import { useState, useRef } from "react";
import { flagUrl, isCorrectGuess, pickRandomCountries } from "./countries.js";
import "../styles.css";

const ROUND_OPTIONS = [5, 10, 15, 20, 25, 30, 50];

export default function App() {
  // null until the player starts a game. Once set, holds the chosen flags.
  const [flags, setFlags] = useState(null);
  const [rounds, setRounds] = useState(ROUND_OPTIONS[0]);

  function startGame(count) {
    setFlags(pickRandomCountries(count));
  }

  return (
    <div className="app">
      <h1>Flag Guessing Game</h1>
      {flags === null ? (
        <StartScreen
          rounds={rounds}
          setRounds={setRounds}
          onStart={() => startGame(rounds)}
        />
      ) : (
        <Game flags={flags} />
      )}
    </div>
  );
}

function StartScreen({ rounds, setRounds, onStart }) {
  return (
    <div className="round start-screen">
      <p className="round-label">How many rounds do you want to play?</p>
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
      <button className="guess-button start-button" onClick={onStart}>
        Start game
      </button>
    </div>
  );
}

function Game({ flags }) {
  const [current, setCurrent] = useState(0); // index into flags (0-based)
  const [guess, setGuess] = useState("");
  const [results, setResults] = useState([]); // { round, country, correct, guess }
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
    <>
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
