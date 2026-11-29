// The drawings for the roles on the programme (and the offline radio, and the blank board for words it won't wear).
// Each draws into a list of shapes: (shapes, costume, rng). Text from the address only ever lands in a text node.

import { FADED, INK, RED, W, circle, fitTitle, ghostIcon, line, path, rough, squiggle, textShape, title } from './shapes.js';

export const ORDINARY_DRAW = {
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
  blank(s) {
    s.push(textShape(W / 2, 128, '…', { size: 44, fill: FADED }));
  },
};
