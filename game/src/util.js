// Super Strikers — Mini Soccer Cup: small pure helpers shared by every module.

export function clamp(v, a, b) {
  return v < a ? a : v > b ? b : v;
}

export function dist(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.hypot(dx, dy);
}

export function angTo(a, b) {
  return Math.atan2(b.y - a.y, b.x - a.x);
}

// Seconds remaining -> "M:SS" (never negative, rounds up so 2:00 shows at kick-off).
export function fmtTime(s) {
  s = Math.max(0, Math.ceil(s));
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
}
