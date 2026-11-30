// Small tools the 404 stage shares: element lookup, media queries, timings, the clock, SVG drawing, the on-air tab
// icon, and fitting text on the easel. No state of their own.

const SVG_NS = 'http://www.w3.org/2000/svg';
export const $ = (id) => document.getElementById(id);
// Reduced motion: the system setting, or the page's own "Pause motion" switch (a class on <html>, remembered).
export const prefersReducedMotion = () => Boolean(globalThis.document?.documentElement.classList.contains('is-still'))
  || (globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);
export const wide = () => globalThis.matchMedia?.('(min-width: 901px)').matches ?? true;
export const touch = () => globalThis.matchMedia?.('(pointer: coarse)').matches ?? false;
export const LINE_GAP_MS = 750;
export const KNOCK_GAP_MS = 520;
export const RELIGHT_MS = 2400; // the ghost light never stays off for long: someone always switches it back on
export const SIGNAL_AFTER_MS = 2500; // after the last line of the show, the ghost light starts its Morse
export const NOTE_AFTER_MS = 6000; // on a later visit, a note from the call board drifts onto the stage after that

/** Which performance it is, by the visitor's own clock. */
export function showTime(hour = new Date().getHours()) {
  if (hour < 5) return 'late';
  if (hour < 12) return 'rehearsal';
  if (hour < 17) return 'matinee';
  return 'tonight';
}

/** Turn a list of shapes ({ tag, attrs, text }) into SVG elements inside `group`. Text only ever goes in text nodes. */
export function drawShapes(group, shapes) {
  group.replaceChildren();
  for (const s of shapes) {
    const node = document.createElementNS(SVG_NS, s.tag);
    for (const [k, v] of Object.entries(s.attrs)) if (v !== undefined && v !== null) node.setAttribute(k, String(v));
    if (s.text !== undefined) node.textContent = s.text;
    group.appendChild(node);
  }
}

/** A new SVG group, for drawings added on the fly (the lost flats at the curtain call). */
export const svgGroup = () => document.createElementNS(SVG_NS, 'g');

// While the understudy is on air, the browser tab says so: a red recording dot for the icon.
const ON_AIR_ICON = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Ccircle cx='16' cy='16' r='14' fill='%23ff5c61'/%3E%3Ccircle cx='16' cy='16' r='6' fill='%23fff6f2'/%3E%3C/svg%3E";
export function onAirIcon(live) {
  const icon = document.querySelector('link[rel="icon"][type="image/svg+xml"]');
  if (!icon) return;
  icon.dataset.offAir ??= icon.getAttribute('href');
  icon.setAttribute('href', live ? ON_AIR_ICON : icon.dataset.offAir);
}

// Squeeze a line on the easel only when it is wider than the board in the font this browser actually has. Takes
// [element, max width] pairs: every width is read first, then written, so the page is laid out once, not per line.
export function fitOnBoard(pairs) {
  const widths = pairs.map(([el]) => {
    try { return el.getComputedTextLength(); } catch { return 0; }
  });
  pairs.forEach(([el, max], i) => {
    if (widths[i] <= max) return;
    el.setAttribute('textLength', String(max));
    el.setAttribute('lengthAdjust', 'spacingAndGlyphs');
  });
}
