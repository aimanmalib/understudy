// The marker kit for the cardboard: the board's size, the inks, and small shape makers (a rough box, a line, a
// circle, text that fits). Pure data, no DOM. Used by the drawings in draw-ordinary.js and draw-secret.js.

export const W = 300;
export const H = 230;
export const INK = '#25314d';
export const RED = '#a3263a';
export const FADED = '#86663a';
export const TAPE = '#eee6cf';
export const BOX_PRINT = ['THIS SIDE UP ↑', 'FRAGILE', 'PROPS DEPT.', 'KEEP DRY', 'STAGE LEFT', 'DO NOT BEND'];

export function textShape(x, y, text, { size = 16, anchor = 'middle', fill = INK, font = 'mk', weight } = {}) {
  return { tag: 'text', attrs: { x, y, 'font-size': size, 'text-anchor': anchor, fill, class: font, 'font-weight': weight }, text: String(text) };
}

export function rough(rng, x, y, w, h, { stroke = INK, fill = 'none', sw = 3 } = {}) {
  const j = () => rng.range(-1.8, 1.8).toFixed(1);
  const d = `M${x + +j()} ${y + +j()}L${x + w + +j()} ${y + +j()}L${x + w + +j()} ${y + h + +j()}L${x + +j()} ${y + h + +j()}Z`;
  return { tag: 'path', attrs: { d, fill, stroke, 'stroke-width': sw, 'stroke-linejoin': 'round' } };
}

export function line(x1, y1, x2, y2, { stroke = INK, sw = 3 } = {}) {
  return { tag: 'line', attrs: { x1, y1, x2, y2, stroke, 'stroke-width': sw, 'stroke-linecap': 'round' } };
}

export function circle(cx, cy, r, { stroke = INK, fill = 'none', sw = 3 } = {}) {
  return { tag: 'circle', attrs: { cx, cy, r, stroke, fill, 'stroke-width': sw } };
}

export function path(d, { stroke = INK, fill = 'none', sw = 3 } = {}) {
  return { tag: 'path', attrs: { d, stroke, fill, 'stroke-width': sw, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' } };
}

export function squiggle(rng, x, y, w, { stroke = INK, sw = 2.2 } = {}) {
  let d = `M${x} ${y}`;
  for (let px = x + 10; px <= x + w; px += 10) d += `L${px} ${(y + rng.range(-2.2, 2.2)).toFixed(1)}`;
  return { tag: 'path', attrs: { d, fill: 'none', stroke, 'stroke-width': sw, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: 0.8 } };
}

export function tape(cx, cy, angle) {
  return { tag: 'rect', attrs: { x: -30, y: -8, width: 60, height: 16, fill: TAPE, opacity: 0.82, transform: `translate(${cx} ${cy}) rotate(${angle})` } };
}

/** Split a title into at most two lines and pick a font size that fits `width`. */
export function fitTitle(text, width, max = 30, min = 15) {
  const s = String(text);
  const est = (t, size) => t.length * size * 0.58;
  if (est(s, max) <= width) return { lines: [s], size: max };
  const one = width / (s.length * 0.58);
  if (one >= min + 3) return { lines: [s], size: Math.floor(one) };
  const words = s.split(' ');
  let best = [s.slice(0, Math.ceil(s.length / 2)), s.slice(Math.ceil(s.length / 2))];
  if (words.length > 1) {
    let split = 1;
    let bestDiff = Infinity;
    for (let i = 1; i < words.length; i += 1) {
      const a = words.slice(0, i).join(' ');
      const b = words.slice(i).join(' ');
      const diff = Math.abs(a.length - b.length);
      if (diff < bestDiff) {
        bestDiff = diff;
        split = i;
      }
    }
    best = [words.slice(0, split).join(' '), words.slice(split).join(' ')];
  }
  const longest = Math.max(...best.map((l) => l.length));
  const size = Math.max(min, Math.min(max, Math.floor(width / (longest * 0.58))));
  return { lines: best, size };
}

export function title(shapes, text, y, { width = 260, max = 30, min = 15, fill = INK, x = W / 2, anchor = 'middle' } = {}) {
  const fit = fitTitle(text, width, max, min);
  fit.lines.forEach((l, i) => shapes.push(textShape(x, y + i * (fit.size + 4), l, { size: fit.size, fill, anchor })));
  return y + (fit.lines.length - 1) * (fit.size + 4);
}

export function ghostIcon(cx, cy, s) {
  const d = `M${cx} ${cy - 14 * s}c${-9 * s} 0 ${-13 * s} ${7 * s} ${-13 * s} ${15 * s}v${15 * s}l${4 * s} ${-3 * s} ${4 * s} ${3 * s} ${5 * s} ${-3 * s} ${4 * s} ${3 * s} ${4 * s} ${-3 * s} ${5 * s} ${3 * s} ${4 * s} ${-3 * s} ${4 * s} ${3 * s}v${-15 * s}c0 ${-8 * s} ${-4 * s} ${-15 * s} ${-13 * s} ${-15 * s}z`;
  return [path(d, { sw: 2.2 }), circle(cx - 4 * s, cy - 3 * s, 1.6 * s, { fill: INK, sw: 0 }), circle(cx + 4 * s, cy - 3 * s, 1.6 * s, { fill: INK, sw: 0 })];
}
