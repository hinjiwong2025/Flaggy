import { useEffect, useRef, useState } from "react";
import { formatTime } from "./formatTime.js";

const EDGE = 8; // minimum gap (px) kept between the window and the viewport edge

// Floating, draggable window holding the game timer and its on/off toggle.
// It starts in the top-right corner (positioned by CSS); once dragged it is
// placed with explicit left/top coordinates.
export default function TimerWindow({ enabled, locked, onToggle, elapsedMs }) {
  const ref = useRef(null);
  const drag = useRef(null); // pointer offset inside the window while dragging
  const [pos, setPos] = useState(null); // null = default corner, else { left, top }

  // Keep the window fully on screen.
  function clamp(left, top) {
    const el = ref.current;
    const maxLeft = Math.max(EDGE, window.innerWidth - el.offsetWidth - EDGE);
    const maxTop = Math.max(EDGE, window.innerHeight - el.offsetHeight - EDGE);
    return {
      left: Math.min(Math.max(EDGE, left), maxLeft),
      top: Math.min(Math.max(EDGE, top), maxTop),
    };
  }

  function onPointerDown(e) {
    if (e.button !== 0) return; // left mouse button / primary touch only
    e.preventDefault(); // stop the drag from selecting page text
    const rect = ref.current.getBoundingClientRect();
    drag.current = { dx: e.clientX - rect.left, dy: e.clientY - rect.top };
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function onPointerMove(e) {
    if (!drag.current) return;
    setPos(clamp(e.clientX - drag.current.dx, e.clientY - drag.current.dy));
  }

  function onPointerUp() {
    drag.current = null;
  }

  // If the browser window shrinks, pull a dragged timer back on screen.
  const moved = pos !== null;
  useEffect(() => {
    if (!moved) return;
    const onResize = () => setPos((p) => clamp(p.left, p.top));
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [moved]);

  return (
    <div
      ref={ref}
      className="timer-window"
      style={pos ? { left: pos.left, top: pos.top, right: "auto" } : undefined}
    >
      <div
        className="timer-window-handle"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        title="Drag to move"
      >
        <span aria-hidden="true">⠿</span> Timer
      </div>
      <div className="timer-window-body">
        {enabled && <p className="timer-window-time">⏱ {formatTime(elapsedMs)}</p>}
        <button
          type="button"
          className={`round-option ${enabled ? "selected" : ""}`}
          aria-pressed={enabled}
          disabled={locked}
          title={locked ? "Can be changed before your first answer" : undefined}
          onClick={onToggle}
        >
          {enabled ? "On" : "Off"}
        </button>
      </div>
    </div>
  );
}
