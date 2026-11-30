// The props department cuts the cardboard moon backstage to tonight's real phase: a little more of it each night up to
// full, then a little less. Pure functions: the phase from the date, and the shape for the SVG path.

const SYNODIC_DAYS = 29.530588853;
const A_NEW_MOON = Date.UTC(2000, 0, 6, 18, 14) / 86_400_000; // 6 January 2000, 18:14 UTC, in days

/** Tonight's phase, 0 to 1: 0 is a new moon, 0.5 a full moon. */
export function moonPhase(date = new Date()) {
  const days = date.getTime() / 86_400_000 - A_NEW_MOON;
  return (((days % SYNODIC_DAYS) + SYNODIC_DAYS) % SYNODIC_DAYS) / SYNODIC_DAYS;
}

/**
 * The lit part of a moon of radius r at (cx, cy) as an SVG path: the outer edge is a half circle on the lit side
 * (right while waxing, left while waning) and the terminator an ellipse arc. Around a new moon a thin sliver is kept,
 * so the prop is still there to be found.
 */
export function moonPath(phase, cx = 176, cy = 206, r = 38) {
  const k = Math.min(0.85, Math.cos(2 * Math.PI * phase)); // 1 at a new moon, -1 at a full moon
  const waxing = phase < 0.5;
  const outer = waxing ? 1 : 0;
  const inner = waxing === (k > 0) ? 0 : 1;
  const rx = (Math.abs(k) * r).toFixed(1);
  return `M${cx} ${cy - r}A${r} ${r} 0 0 ${outer} ${cx} ${cy + r}A${rx} ${r} 0 0 ${inner} ${cx} ${cy - r}Z`;
}
