// Format milliseconds for display: "3.4s" under a minute, "2:05.3" from a minute up.
export function formatTime(ms) {
  // Round to tenths first so values like 59.96s become "1:00.0", not "60.0s".
  const tenths = Math.round(ms / 100);
  if (tenths < 600) return `${(tenths / 10).toFixed(1)}s`;
  const minutes = Math.floor(tenths / 600);
  const seconds = ((tenths % 600) / 10).toFixed(1).padStart(4, "0");
  return `${minutes}:${seconds}`;
}
