# Flag Guessing Game

A simple React (Vite) flag-guessing game. A random flag is shown; type the
country name and press **Enter** (key or button). Each guess is listed below
with the round number, the flag, and a correct (✓, green) or wrong (✗, red)
result. Five rounds per game. **Refresh the page to start a fresh game.**

## Stack

- React 18 + Vite (JS/JSX, no TypeScript).
- Flag images from [flagcdn.com](https://flagcdn.com/) (`https://flagcdn.com/w320/{code}.png`).
- Country dataset (name + aliases) bundled in `src/countries.js`.

## Run it (VS Code / local)

You need [Node.js](https://nodejs.org/) 18+ installed.

```bash
# from the flag-game/ directory
npm install     # installs React + Vite (first time only)
npm run dev     # starts the dev server
```

Vite prints a local URL (default **http://localhost:5173**). Open it in your
browser. The dev server has hot reload — edits appear instantly.

Other commands:

```bash
npm run build     # production build into dist/
npm run preview   # serve the production build locally
```

> The app loads flag images from flagcdn.com, so your browser needs internet
> access.

## Matching rules

Answers are matched case-insensitively and with surrounding whitespace trimmed.
Accents/diacritics and common punctuation (periods, apostrophes) are ignored,
and common aliases are accepted (e.g. `USA` / `America` for United States,
`UK` / `Britain` for United Kingdom). See `aliases` in `src/countries.js`.

## Files

- `index.html` — Vite entry HTML.
- `src/main.jsx` — mounts the React app.
- `src/App.jsx` — the game component and results list.
- `src/countries.js` — country dataset + helpers (`flagUrl`, `isCorrectGuess`,
  `pickRandomCountries`).
- `styles.css` — styling.
- `vite.config.js` — Vite + React plugin config.
- `package.json` — dependencies and scripts.
