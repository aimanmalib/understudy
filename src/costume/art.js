// The drawing on the cardboard: a list of SVG shapes for each costume, in marker. Pure data (no DOM), so it can be
// tested in Node; stage.js turns the list into elements. Text from the address only ever lands in a text node.

import { seeded } from '../hash.js';

export const W = 300;
export const H = 230;
const INK = '#25314d';
const RED = '#a3263a';
const FADED = '#86663a';
const TAPE = '#eee6cf';
const BOX_PRINT = ['THIS SIDE UP ↑', 'FRAGILE', 'PROPS DEPT.', 'KEEP DRY', 'STAGE LEFT', 'DO NOT BEND'];

function textShape(x, y, text, { size = 16, anchor = 'middle', fill = INK, font = 'mk', weight } = {}) {
  return { tag: 'text', attrs: { x, y, 'font-size': size, 'text-anchor': anchor, fill, class: font, 'font-weight': weight }, text: String(text) };
}

function rough(rng, x, y, w, h, { stroke = INK, fill = 'none', sw = 3 } = {}) {
  const j = () => rng.range(-1.8, 1.8).toFixed(1);
  const d = `M${x + +j()} ${y + +j()}L${x + w + +j()} ${y + +j()}L${x + w + +j()} ${y + h + +j()}L${x + +j()} ${y + h + +j()}Z`;
  return { tag: 'path', attrs: { d, fill, stroke, 'stroke-width': sw, 'stroke-linejoin': 'round' } };
}

function line(x1, y1, x2, y2, { stroke = INK, sw = 3 } = {}) {
  return { tag: 'line', attrs: { x1, y1, x2, y2, stroke, 'stroke-width': sw, 'stroke-linecap': 'round' } };
}

function circle(cx, cy, r, { stroke = INK, fill = 'none', sw = 3 } = {}) {
  return { tag: 'circle', attrs: { cx, cy, r, stroke, fill, 'stroke-width': sw } };
}

function path(d, { stroke = INK, fill = 'none', sw = 3 } = {}) {
  return { tag: 'path', attrs: { d, stroke, fill, 'stroke-width': sw, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' } };
}

function squiggle(rng, x, y, w, { stroke = INK, sw = 2.2 } = {}) {
  let d = `M${x} ${y}`;
  for (let px = x + 10; px <= x + w; px += 10) d += `L${px} ${(y + rng.range(-2.2, 2.2)).toFixed(1)}`;
  return { tag: 'path', attrs: { d, fill: 'none', stroke, 'stroke-width': sw, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: 0.8 } };
}

function tape(cx, cy, angle) {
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

function title(shapes, text, y, { width = 260, max = 30, min = 15, fill = INK, x = W / 2, anchor = 'middle' } = {}) {
  const fit = fitTitle(text, width, max, min);
  fit.lines.forEach((l, i) => shapes.push(textShape(x, y + i * (fit.size + 4), l, { size: fit.size, fill, anchor })));
  return y + (fit.lines.length - 1) * (fit.size + 4);
}

function ghostIcon(cx, cy, s) {
  const d = `M${cx} ${cy - 14 * s}c${-9 * s} 0 ${-13 * s} ${7 * s} ${-13 * s} ${15 * s}v${15 * s}l${4 * s} ${-3 * s} ${4 * s} ${3 * s} ${5 * s} ${-3 * s} ${4 * s} ${3 * s} ${4 * s} ${-3 * s} ${5 * s} ${3 * s} ${4 * s} ${-3 * s} ${4 * s} ${3 * s}v${-15 * s}c0 ${-8 * s} ${-4 * s} ${-15 * s} ${-13 * s} ${-15 * s}z`;
  return [path(d, { sw: 2.2 }), circle(cx - 4 * s, cy - 3 * s, 1.6 * s, { fill: INK, sw: 0 }), circle(cx + 4 * s, cy - 3 * s, 1.6 * s, { fill: INK, sw: 0 })];
}

const DRAW = {
  pricing(s, c, rng) {
    title(s, c.title === 'Somewhere' ? 'Pricing' : c.title, 38, { max: 24 });
    const plans = [['Basic', '$?'], ['Pro', '$??'], ['Ghost', '$???']];
    plans.forEach(([name, price], i) => {
      const x = 24 + i * 88;
      const hot = i === 1;
      s.push(rough(rng, x, hot ? 56 : 64, 76, hot ? 138 : 124, { stroke: hot ? RED : INK }));
      if (hot) s.push(textShape(x + 38, 72, 'BEST', { size: 10, fill: RED }));
      s.push(textShape(x + 38, 92, name, { size: 14 }));
      s.push(textShape(x + 38, 128, price, { size: 22, fill: hot ? RED : INK }));
      s.push(rough(rng, x + 12, 152, 52, 22, { sw: 2.4 }));
      s.push(textShape(x + 38, 168, 'Pick', { size: 11 }));
    });
  },
  article(s, c, rng) {
    const end = title(s, c.title, 36, { width: 262, max: 22, min: 13, x: 20, anchor: 'start' });
    s.push(textShape(20, end + 20, 'by The Understudy · just now', { size: 10, anchor: 'start', fill: FADED }));
    const top = end + 32;
    s.push(rough(rng, 20, top, 104, 80, { sw: 2.4 }));
    s.push(line(24, top + 4, 120, top + 76, { sw: 1.6 }), line(120, top + 4, 24, top + 76, { sw: 1.6 }));
    for (let i = 0; i < 5; i += 1) s.push(squiggle(rng, 136, top + 8 + i * 16, 140));
    for (let i = 0; i < 2; i += 1) s.push(squiggle(rng, 20, top + 98 + i * 15, 256));
  },
  login(s, c, rng) {
    s.push(textShape(W / 2, 40, 'Sign in', { size: 26 }));
    s.push(textShape(62, 72, 'Name', { size: 11, anchor: 'start' }), rough(rng, 60, 78, 180, 26, { sw: 2.4 }));
    s.push(textShape(70, 96, 'anyone', { size: 13, anchor: 'start', fill: FADED }));
    s.push(textShape(62, 124, 'Password', { size: 11, anchor: 'start' }), rough(rng, 60, 130, 180, 26, { sw: 2.4 }));
    s.push(textShape(70, 150, '••••••••', { size: 14, anchor: 'start' }));
    s.push(rough(rng, 100, 172, 100, 30, { stroke: RED }), textShape(W / 2, 193, 'Enter', { size: 15, fill: RED }));
  },
  shop(s, c, rng) {
    s.push(textShape(W / 2, 36, c.title === 'Somewhere' ? 'Shop' : c.title, { size: 20 }));
    s.push(path('M40 96l60-24 60 24-60 24z M40 96v64l60 24v-64 M160 96v64l-60 24', { sw: 2.8 }));
    s.push(textShape(100, 162, '?', { size: 40, fill: RED }));
    s.push(path('M196 80l64 0 14 18-14 18-64 0z', { sw: 2.6 }), circle(206, 98, 4, { sw: 2 }));
    s.push(textShape(236, 104, '$0.00', { size: 15, fill: RED }));
    s.push(rough(rng, 186, 150, 92, 30, { sw: 2.6 }), textShape(232, 170, 'Add to cart', { size: 12 }));
  },
  about(s, c, rng) {
    s.push(textShape(W / 2, 38, 'About us', { size: 24 }));
    const names = ['Me', 'Also me', 'Me again'];
    names.forEach((n, i) => {
      const cx = 66 + i * 84;
      s.push(rough(rng, cx - 32, 58, 64, 70, { sw: 2.4 }));
      s.push(...ghostIcon(cx, 98, 1.25));
      s.push(textShape(cx, 148, n, { size: 12 }));
    });
    for (let i = 0; i < 3; i += 1) s.push(squiggle(rng, 30, 172 + i * 15, 240));
  },
  contact(s, c, rng) {
    s.push(textShape(W / 2, 38, 'Contact us', { size: 24 }));
    s.push(rough(rng, 26, 62, 128, 86), path('M26 62l64 46 64-46', { sw: 2.6 }));
    s.push(textShape(222, 86, 'Call', { size: 12 }), textShape(222, 110, '404-404-404', { size: 15, fill: RED }));
    s.push(textShape(222, 140, '@', { size: 30 }));
    for (let i = 0; i < 2; i += 1) s.push(squiggle(rng, 26, 176 + i * 16, 248));
  },
  docs(s, c, rng) {
    s.push(rough(rng, 22, 44, 126, 160, { sw: 2.6 }), rough(rng, 152, 44, 126, 160, { sw: 2.6 }));
    s.push(textShape(85, 72, 'Chapter 404', { size: 14 }));
    for (let i = 0; i < 6; i += 1) s.push(squiggle(rng, 34, 92 + i * 16, 100, { sw: 1.8 }));
    s.push(textShape(162, 78, `GET ${c.title === 'Somewhere' ? '/page' : '/…'}`, { size: 12, anchor: 'start', font: 'mono' }));
    s.push(textShape(162, 100, '→ 404', { size: 13, anchor: 'start', font: 'mono', fill: RED }));
    s.push(textShape(162, 124, '// it is', { size: 11, anchor: 'start', font: 'mono', fill: FADED }));
    s.push(textShape(162, 140, '// fine', { size: 11, anchor: 'start', font: 'mono', fill: FADED }));
  },
  careers(s, c, rng) {
    s.push(rough(rng, 30, 22, 240, 34, { stroke: RED }), textShape(W / 2, 46, 'We’re hiring!', { size: 20, fill: RED }));
    [['Understudy', 'Always on call'], ['Ghost light', 'Night shift']].forEach(([role, sub], i) => {
      const x = 24 + i * 132;
      s.push(rough(rng, x, 72, 120, 120, { sw: 2.6 }));
      s.push(textShape(x + 60, 100, role, { size: 15 }), textShape(x + 60, 120, sub, { size: 10, fill: FADED }));
      s.push(squiggle(rng, x + 14, 140, 92, { sw: 1.8 }));
      s.push(rough(rng, x + 28, 156, 64, 24, { sw: 2.2 }), textShape(x + 60, 173, 'Apply', { size: 12 }));
    });
  },
  events(s, c, rng) {
    s.push(textShape(W / 2, 34, "What's on", { size: 22 }));
    const hot = 3 + rng.int(20);
    for (let r = 0; r < 4; r += 1) {
      for (let col = 0; col < 7; col += 1) {
        const n = r * 7 + col + 1;
        const x = 30 + col * 35;
        const y = 54 + r * 34;
        s.push(rough(rng, x, y, 32, 30, { sw: 1.6 }));
        s.push(textShape(x + 16, y + 20, String(n), { size: 11, fill: n === hot ? RED : INK }));
        if (n === hot) s.push(circle(x + 16, y + 15, 17, { stroke: RED, sw: 2.6 }));
      }
    }
    s.push(textShape(W / 2, 208, 'Doors open: never', { size: 12, fill: FADED }));
  },
  generic(s, c, rng) {
    s.push(circle(32, 30, 11, { sw: 2.4 }), squiggle(rng, 50, 30, 50, { sw: 2 }));
    for (let i = 0; i < 3; i += 1) s.push(line(196 + i * 28, 30, 214 + i * 28, 30, { sw: 2.4 }));
    s.push(textShape(W / 2, 74, 'Welcome to', { size: 14, fill: FADED }));
    const end = title(s, c.title, 104, { width: 256, max: 30, min: 15, fill: RED });
    s.push(textShape(W / 2, end + 24, 'est. just now', { size: 11, fill: FADED }));
    s.push(rough(rng, 94, end + 40, 112, 30), textShape(W / 2, end + 60, 'Get started', { size: 13 }));
  },
  numbers(s, c) {
    s.push(textShape(W / 2, 40, 'Page', { size: 16, fill: FADED }));
    const fit = fitTitle(c.n || '0', 240, 70, 24);
    s.push(textShape(W / 2, 112, fit.lines.join(''), { size: fit.size, fill: RED }));
    s.push(textShape(W / 2, 140, 'of the phone book', { size: 13 }));
    for (let i = 0; i < 3; i += 1) {
      s.push(line(40, 166 + i * 18, 200, 166 + i * 18, { sw: 1.4 }));
      s.push(textShape(252, 170 + i * 18, 'BUSY', { size: 10, fill: RED }));
    }
  },
  vault(s) {
    s.push(textShape(W / 2, 30, 'VAULT', { size: 18 }));
    s.push(circle(150, 124, 82, { sw: 5 }), circle(150, 124, 64, { sw: 2.4 }));
    s.push(circle(150, 124, 22, { sw: 3 }));
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2;
      s.push(line(150 + Math.cos(a) * 26, 124 + Math.sin(a) * 26, 150 + Math.cos(a) * 32, 124 + Math.sin(a) * 32, { sw: 2 }));
    }
    for (const a of [0, 2.09, 4.19]) s.push(line(150, 124, 150 + Math.cos(a) * 54, 124 + Math.sin(a) * 54, { sw: 4 }));
    for (const [x, y] of [[84, 72], [216, 72], [84, 176], [216, 176]]) s.push(circle(x, y, 5, { fill: INK, sw: 0 }));
    s.push(textShape(W / 2, 222, 'No robots inside', { size: 11, fill: FADED }));
  },
  self404(s) {
    s.push(textShape(W / 2, 40, 'THE 404 PAGE', { size: 14, fill: FADED }));
    s.push(textShape(W / 2, 144, '404', { size: 96, fill: RED }));
    s.push(textShape(W / 2, 184, '(played by itself)', { size: 13 }));
  },
  literal(s) {
    s.push(textShape(W / 2, 70, 'This page', { size: 24 }), textShape(W / 2, 104, 'does not exist', { size: 24 }));
    s.push(path('M110 150l26 26 54-58', { stroke: RED, sw: 7 }));
  },
  skull(s) {
    s.push(textShape(W / 2, 30, 'Alas!', { size: 18, fill: RED }));
    s.push(path('M150 50c-46 0-70 30-70 66 0 22 10 36 26 46v24h88v-24c16-10 26-24 26-46 0-36-24-66-70-66z', { sw: 3.2, fill: '#efe6d2' }));
    s.push(path('M108 112c0-12 10-20 22-20s18 10 16 20-14 16-24 16-14-6-14-16z M192 112c0-12-10-20-22-20s-18 10-16 20 14 16 24 16 14-6 14-16z', { fill: INK, sw: 0 }));
    s.push(path('M150 132l-8 16h16z', { fill: INK, sw: 0 }));
    for (let i = 0; i < 5; i += 1) s.push(line(116 + i * 17, 166, 116 + i * 17, 184, { sw: 2.2 }));
    s.push(textShape(W / 2, 214, 'poor Yorick', { size: 12, fill: FADED }));
  },
  bear(s) {
    s.push(circle(104, 64, 20, { fill: '#5b4127', stroke: INK }), circle(196, 64, 20, { fill: '#5b4127', stroke: INK }));
    s.push(circle(150, 116, 66, { fill: '#6d4e2e', stroke: INK }));
    s.push(circle(126, 104, 6, { fill: INK, sw: 0 }), circle(174, 104, 6, { fill: INK, sw: 0 }));
    s.push({ tag: 'ellipse', attrs: { cx: 150, cy: 140, rx: 26, ry: 18, fill: '#c8a07a', stroke: INK, 'stroke-width': 2.4 } });
    s.push(path('M142 134h16l-8 8z', { fill: INK, sw: 0 }));
    s.push(textShape(W / 2, 214, 'GRRR (cardboard)', { size: 14, fill: RED }));
  },
  scottish(s) {
    s.push(path('M86 140l-8-70 40 34 32-50 32 50 40-34-8 70z', { fill: '#d9b24a', stroke: INK, sw: 3 }));
    s.push(circle(118, 124, 6, { fill: RED, sw: 0 }), circle(150, 120, 7, { fill: RED, sw: 0 }), circle(182, 124, 6, { fill: RED, sw: 0 }));
    s.push(textShape(W / 2, 182, 'Shh! Don’t say it.', { size: 18, fill: RED }));
  },
  leg(s) {
    s.push(path('M128 34h40l-4 90 6 64h34v20h-64l-6-84z', { fill: '#efe6d2', sw: 3 }));
    s.push(textShape(W / 2, 222, 'Break a leg!', { size: 14, fill: RED }));
  },
  ghost(s) {
    s.push(...ghostIcon(150, 110, 4));
    s.push(textShape(W / 2, 214, 'BOO (sorry)', { size: 16, fill: RED }));
  },
  mirror(s) {
    s.push({ tag: 'ellipse', attrs: { cx: 150, cy: 112, rx: 70, ry: 86, fill: '#e9e3d6', stroke: '#b38a3a', 'stroke-width': 8 } });
    s.push(...ghostIcon(150, 118, 2.6));
    s.push(textShape(W / 2, 222, 'The Understudy', { size: 13, fill: FADED }));
  },
  balcony(s, c, rng) {
    s.push(circle(236, 46, 22, { fill: '#efe6d2', stroke: INK }));
    s.push(rough(rng, 30, 120, 200, 16));
    for (let i = 0; i < 9; i += 1) s.push(line(42 + i * 22, 136, 42 + i * 22, 188, { sw: 3 }));
    s.push(line(26, 190, 234, 190, { sw: 4 }));
    s.push(textShape(110, 92, 'Wherefore?', { size: 20, fill: RED }));
  },
  offline(s, c, rng) {
    s.push(line(214, 52, 254, 14, { sw: 2.4 }));
    s.push(rough(rng, 40, 52, 220, 140, { fill: '#5a3d24' }));
    s.push(circle(102, 122, 40, { fill: '#2c2018' }));
    for (let i = 0; i < 4; i += 1) s.push(line(72, 104 + i * 12, 132, 104 + i * 12, { stroke: '#8e7556', sw: 2 }));
    s.push(rough(rng, 160, 82, 82, 30, { fill: '#e8dcbf', sw: 2 }));
    s.push(line(186, 84, 186, 110, { stroke: RED, sw: 2 }));
    s.push(circle(176, 152, 12, { fill: '#2c2018' }), circle(222, 152, 12, { fill: '#2c2018' }));
    s.push(textShape(W / 2, 222, 'NO SIGNAL', { size: 13, fill: RED }));
  },
  keyboard(s, c, rng) {
    s.push(textShape(W / 2, 34, 'You pressed these', { size: 17 }));
    const pressed = new Set(String(c.title || '').toLowerCase());
    const rows = [['qwertyuiop', 15], ['asdfghjkl', 28], ['zxcvbnm', 48]];
    rows.forEach(([keys, x0], r) => {
      [...keys].forEach((k, i) => {
        const x = x0 + i * 27;
        const y = 56 + r * 31;
        const on = pressed.has(k);
        s.push(rough(rng, x, y, 24, 25, { sw: 2, fill: on ? RED : 'none', stroke: on ? RED : INK }));
        s.push(textShape(x + 12, y + 18, k.toUpperCase(), { size: 12, fill: on ? '#f6ecda' : INK }));
      });
    });
    s.push(rough(rng, 78, 152, 144, 22, { sw: 2 }));
    s.push(textShape(W / 2, 202, String(c.title || '').slice(0, 24), { size: 15, fill: RED, font: 'mono' }));
  },
  testcard(s, c, rng) {
    const bars = ['#ddd6c6', '#d6c25a', '#6db3b0', '#78a65b', '#a4689c', '#b4544c', '#4b5c97'];
    bars.forEach((fill, i) => s.push({ tag: 'rect', attrs: { x: 45 + i * 30, y: 46, width: 30, height: 104, fill, opacity: 0.85 } }));
    s.push(circle(W / 2, 98, 66, { sw: 3 }));
    s.push(line(W / 2 - 66, 98, W / 2 + 66, 98, { sw: 2 }), line(W / 2, 32, W / 2, 164, { sw: 2 }));
    s.push(rough(rng, 98, 84, 104, 28, { fill: '#efe6d2', sw: 2.4 }), textShape(W / 2, 104, 'TEST', { size: 18 }));
    s.push(textShape(W / 2, 186, 'Testing, testing…', { size: 15, fill: RED }));
    s.push(textShape(W / 2, 208, String(c.title || '').slice(0, 24), { size: 12, fill: FADED, font: 'mono' }));
  },
  chandelier(s) {
    s.push(line(150, 14, 150, 40, { sw: 2 }));
    s.push(path('M90 64q60 40 120 0M100 64l-6 26M150 74v26M200 64l6 26M120 70l-4 24M180 70l4 24', { sw: 2.6 }));
    s.push(path('M112 40h76l-10 24h-56z', { fill: '#d9b24a', sw: 2.6 }));
    for (const x of [94, 116, 150, 184, 206]) s.push(circle(x, 100, 5, { fill: '#ffe7a8', sw: 1.6 }));
    s.push(path('M118 150c10-14 26-20 32-20s22 6 32 20c-8 10-20 16-32 16s-24-6-32-16z', { fill: '#efe6d2', sw: 2.6 }));
    s.push(circle(138, 148, 5, { fill: INK, sw: 0 }), circle(162, 148, 5, { fill: INK, sw: 0 }));
    s.push(textShape(W / 2, 206, 'The chandelier stays up', { size: 13, fill: RED }));
  },
  roses(s) {
    for (const [x, y] of [[118, 70], [150, 58], [182, 70], [134, 92], [166, 92]]) {
      s.push(circle(x, y, 15, { fill: '#b4364a', sw: 2.4 }), path(`M${x - 6} ${y}q6-8 12 0q-6 8-12 0`, { stroke: '#6e1524', sw: 1.8 }));
    }
    s.push(path('M150 110l-30 80M150 110l0 84M150 110l30 80', { stroke: '#3f6b3b', sw: 3 }));
    s.push(path('M128 160h44l-8 18h-28z', { fill: '#efe6d2', sw: 2.4 }));
    s.push(textShape(W / 2, 214, 'Encore!', { size: 18, fill: RED }));
  },
  interval(s, c, rng) {
    s.push(rough(rng, 40, 32, 220, 74, { fill: '#efe6d2', sw: 3 }));
    s.push(textShape(W / 2, 64, 'INTERVAL', { size: 24 }), textShape(W / 2, 92, '15 minutes', { size: 15, fill: RED }));
    s.push(path('M130 132l20 62 20-62z', { fill: '#d6a46a', sw: 2.4 }));
    s.push(circle(150, 124, 18, { fill: '#f2d9c4', sw: 2.4 }), circle(144, 112, 9, { fill: '#c86f84', sw: 2 }));
    s.push(textShape(W / 2, 220, 'The bar is open', { size: 12, fill: FADED }));
  },
  greenroom(s, c, rng) {
    s.push(rough(rng, 92, 28, 116, 178, { fill: '#4f7a52', sw: 3 }));
    s.push(path('M150 66l7 15 16 2-12 11 3 16-14-8-14 8 3-16-12-11 16-2z', { fill: '#e8c75a', sw: 2 }));
    s.push(circle(190, 124, 5, { fill: '#e8c75a', sw: 1.6 }));
    s.push(textShape(W / 2, 156, 'GREEN ROOM', { size: 14, fill: '#f2ead8' }));
    s.push(textShape(W / 2, 222, 'Cast only (and you)', { size: 12, fill: FADED }));
  },
  teapot(s) {
    s.push(textShape(W / 2, 30, '418', { size: 20, fill: RED }));
    s.push(path('M232 108c22-4 30-22 34-40l10 3c-4 26-18 46-44 52z', { fill: '#efe6d2', sw: 3 }));
    s.push(path('M86 104c-34-2-40 50 6 58', { sw: 6 }));
    s.push({ tag: 'ellipse', attrs: { cx: 158, cy: 128, rx: 78, ry: 56, fill: '#efe6d2', stroke: INK, 'stroke-width': 3.2 } });
    s.push(path('M112 82q46-30 92 0z', { fill: '#d8cbb0', sw: 3 }), circle(158, 62, 8, { fill: '#d8cbb0', sw: 2.6 }));
    s.push(path('M268 56q-8-10 0-20t0-20M282 62q-8-10 0-20', { stroke: FADED, sw: 2.2 }));
    s.push(textShape(158, 136, "I'm a teapot", { size: 18 }));
    s.push(textShape(W / 2, 214, 'short and stout', { size: 13, fill: FADED }));
  },
  faint(s) {
    s.push(textShape(W / 2, 34, '500', { size: 26, fill: RED }));
    s.push(textShape(W / 2, 56, 'Internal Server Error', { size: 13, fill: FADED }));
    s.push(path('M92 186c-34 0-34-50 0-50h104l8 7-8 7 8 7-8 7 8 7-8 7 8 8z', { fill: '#efe6d2', sw: 2.6 }));
    s.push(path('M84 148l10 10M94 148l-10 10M84 166l10 10M94 166l-10 10', { sw: 2.4 }));
    s.push(path('M66 120q8-12 16 0t16 0M106 110q8-12 16 0', { stroke: FADED, sw: 2 }));
    s.push(line(40, 192, 260, 192, { sw: 2 }));
    s.push(textShape(W / 2, 220, '(faints)', { size: 15, fill: RED }));
  },
  gone(s, c, rng) {
    s.push(rough(rng, 50, 30, 200, 112, { fill: '#efe6d2', sw: 3 }));
    s.push(circle(150, 40, 6, { fill: RED, sw: 0 }));
    s.push(textShape(W / 2, 92, 'GONE', { size: 42, fill: RED }));
    s.push(textShape(W / 2, 120, 'no forwarding address', { size: 13 }));
    s.push(rough(rng, 186, 164, 64, 42, { fill: '#8a5a33', sw: 2.6 }), path('M206 164v-9h24v9', { sw: 2.6 }));
    s.push(path('M60 196h104M150 188l14 8-14 8', { stroke: FADED, sw: 2.2 }));
    s.push(textShape(110, 224, 'status 410', { size: 12, fill: FADED, font: 'mono' }));
  },
  fine(s) {
    const green = '#2f7d4f';
    s.push(textShape(W / 2, 40, '200', { size: 24, fill: green }));
    s.push(textShape(W / 2, 122, 'OK', { size: 76, fill: green }));
    s.push(path('M214 70q-9 13 0 18q9-5 0-18z', { fill: '#9cc9e8', stroke: INK, sw: 1.6 }));
    s.push(textShape(W / 2, 168, 'everything is fine', { size: 17 }));
    s.push(textShape(W / 2, 200, '(it is not)', { size: 13, fill: RED }));
  },
  void(s, c) {
    s.push({ tag: 'rect', attrs: { x: 56, y: 34, width: 188, height: 132, rx: 6, fill: 'none', stroke: INK, 'stroke-width': 3, 'stroke-dasharray': '12 9' } });
    s.push(textShape(W / 2, 112, String(c.title || 'null').slice(0, 12), { size: 30, fill: FADED, font: 'mono' }));
    s.push(textShape(W / 2, 206, '(nothing, played beautifully)', { size: 13, fill: RED }));
  },
  emoji(s, c) {
    s.push(textShape(W / 2, 140, String(c.title || '?'), { size: 96, font: 'emo' }));
    s.push(textShape(W / 2, 206, '(hand-made costume)', { size: 14, fill: RED }));
  },
  breadcrumb(s, c, rng) {
    const crumbs = ['Home', ...(c.crumbs || [])].slice(0, 5);
    const lost = (c.lost ?? 0) + 1;
    const y0 = 34;
    crumbs.forEach((crumb, i) => {
      const y = y0 + i * 34;
      const x = 34 + i * 18;
      s.push(rough(rng, x, y, 150, 26, { fill: i >= lost ? '#efe6d2' : '#e2d3b0', sw: 2 }));
      s.push(textShape(x + 10, y + 19, String(crumb), { size: 14, anchor: 'start', fill: i >= lost ? FADED : INK }));
      if (i === lost) s.push(line(x - 4, y + 13, x + 154, y + 13, { stroke: RED, sw: 3 }));
      if (i > 0) s.push(path(`M${x - 10} ${y - 8}l6 8-6 8`, { sw: 2 }));
    });
    s.push(textShape(W / 2, 222, `${c.n || crumbs.length - 1} doors deep`, { size: 13, fill: RED }));
  },
  radio(s, c, rng) {
    s.push(line(214, 40, 250, 8, { sw: 2.4 }));
    s.push(rough(rng, 36, 40, 228, 140, { fill: '#5a3d24' }));
    s.push(circle(100, 112, 40, { fill: '#2c2018' }));
    for (let i = 0; i < 4; i += 1) s.push(line(70, 94 + i * 12, 130, 94 + i * 12, { stroke: '#8e7556', sw: 2 }));
    s.push(rough(rng, 156, 70, 92, 34, { fill: '#e8dcbf', sw: 2 }));
    s.push(textShape(202, 93, '404 kHz', { size: 14, fill: INK }));
    s.push(line(214, 72, 214, 102, { stroke: RED, sw: 2.5 }));
    s.push(circle(176, 146, 12, { fill: '#2c2018' }), circle(226, 146, 12, { fill: '#2c2018' }));
    s.push(textShape(W / 2, 210, 'THE LAST TRANSMISSION', { size: 14, fill: RED }));
  },
  blank(s) {
    s.push(textShape(W / 2, 128, '…', { size: 44, fill: FADED }));
  },
};

/** Every shape for one costume, decorations included. */
export function costumeArt(costume) {
  const rng = seeded(`${costume.seed}#art`);
  const shapes = [
    { tag: 'rect', attrs: { x: 9, y: 10, width: 282, height: 210, fill: 'none', stroke: FADED, 'stroke-width': 1.4, opacity: 0.35, 'stroke-dasharray': '6 5' } },
  ];
  (DRAW[costume.type] || DRAW.generic)(shapes, costume, rng);
  shapes.push(textShape(288, 222, rng.pick(BOX_PRINT), { size: 7, anchor: 'end', fill: FADED, font: 'print' }));
  const corners = [[18, 14], [282, 16], [16, 214], [284, 212]];
  const n = 2 + rng.int(2);
  for (let i = 0; i < n; i += 1) {
    const [x, y] = corners[(i * 3 + rng.int(4)) % 4];
    shapes.push(tape(x, y, rng.range(-38, 38).toFixed(0)));
  }
  return shapes;
}

/** The cardboard outline, a little uneven; torn = one corner ripped away. */
export function boardPath(seed, torn = false) {
  const rng = seeded(`${seed}#board`);
  const j = () => rng.range(-2.5, 2.5).toFixed(1);
  if (!torn) return `M${j()} ${4 + +j()}L${W + +j()} ${j()}L${W + 2 + +j()} ${H - 2 + +j()}L${-2 + +j()} ${H + +j()}Z`;
  return `M${j()} ${4 + +j()}L${W - 64} ${j()}L${W - 52} 14L${W - 40} 8L${W - 24} 30L${W - 14} 26L${W + 2} 52L${W + 2 + +j()} ${H - 2 + +j()}L${-2 + +j()} ${H + +j()}Z`;
}
