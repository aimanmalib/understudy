// The drawings for the secret roles: theatre superstition, status codes, code values, emoji, the radio and a judge.
// Each draws into a list of shapes: (shapes, costume, rng). Text from the address only ever lands in a text node.

import { FADED, INK, RED, W, circle, ghostIcon, line, path, rough, textShape } from './shapes.js';

export const SECRET_DRAW = {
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
  // A judge, any judge: a scorecard on a clipboard, marked in pencil, with the visitor's own scores on it.
  judge(s, c, rng) {
    s.push(rough(rng, 70, 24, 160, 182, { fill: '#9a6b3f' }), rough(rng, 84, 42, 132, 150, { fill: '#f4ecd8', sw: 2 }));
    s.push({ tag: 'rect', attrs: { x: 120, y: 14, width: 60, height: 22, rx: 5, fill: '#d8d2c4', stroke: INK, 'stroke-width': 2.4 } }, circle(150, 24, 4, { fill: '#9a6b3f', sw: 2 }));
    s.push(textShape(W / 2, 66, 'SCORECARD', { size: 15 }), line(96, 74, 204, 74, { stroke: RED, sw: 1.6 }));
    for (const [y, label] of [[100, 'Getting lost'], [126, 'Curiosity'], [152, 'Way home']]) {
      s.push(textShape(96, y, label, { size: 12, anchor: 'start' }), line(96, y + 7, 204, y + 7, { stroke: '#cdbd9c', sw: 1.2 }));
    }
    s.push(textShape(204, 100, '10', { size: 16, anchor: 'end', fill: RED }), textShape(204, 126, '11', { size: 16, anchor: 'end', fill: RED }));
    s.push(circle(195, 120, 13, { stroke: RED, sw: 1.8 }), path('M186 146l6 7 12-15', { stroke: RED, sw: 2.6 }));
    s.push(path('M214 186l48-48 9 9-48 48-13 4z', { fill: '#e3b94a', sw: 2.2 }), path('M262 138l6-6 9 9-6 6', { fill: '#d98c8c', sw: 2.2 }));
    s.push(textShape(W / 2, 222, '(scored in pencil)', { size: 13, fill: FADED }));
  },
};
