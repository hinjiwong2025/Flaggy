import { useMemo } from "react";
import { pickRandomCountries, COUNTRIES } from "./countries.js";

// Full-width strip of flags scrolling right to left.
// `flash` is null, "correct", or "wrong"; it tints the bar green or red.
export default function FlagBar({ flash }) {
  // Shuffle once per page load so the strip order varies between games.
  const flags = useMemo(() => pickRandomCountries(COUNTRIES.length), []);

  return (
    <div className="flag-bar" aria-hidden="true">
      {/* Two copies back to back: the track scrolls by half its width, so the
          second copy lands exactly where the first started, making a seamless loop. */}
      <div className="flag-bar-track">
        {[...flags, ...flags].map((c, i) => (
          <img
            key={i}
            className="flag-bar-flag"
            src={`https://flagcdn.com/h40/${c.code}.png`}
            alt=""
          />
        ))}
      </div>
      <div className={`flag-bar-overlay ${flash ?? ""}`} />
    </div>
  );
}
