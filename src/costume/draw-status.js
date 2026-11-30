// The status codes' own roles: each code a scene from a real theatre, true to what the code means. Every one is
// laid out like 500's: the code and its name at the top, a prop in the middle, a caption in red underneath.
// (200, 410, 418 and 500 are older and live in draw-secret.js.) Each draws into a list of shapes: (shapes, costume, rng).

import { FADED, INK, RED, W, circle, line, path, rough, textShape } from './shapes.js';
import { STATUS_CODES } from '../diagnose.js';

const CARD = '#efe6d2';
const WOOD = '#8a5a33';
const NIGHT = '#2c2018';
const GOLD = '#e8c75a';

// The caption sits above the box print in the corner (art.js), so the two never overlap.
function scene(s, code, caption) {
  s.push(textShape(W / 2, 32, code, { size: 24, fill: RED }), textShape(W / 2, 50, STATUS_CODES[code], { size: 12, fill: FADED }));
  s.push(textShape(W / 2, 210, caption, { size: 13, fill: RED }));
}

// A poster: up to three lines of print, [text, size, colour].
function poster(s, rng, lines) {
  s.push(rough(rng, 62, 62, 176, 96, { fill: CARD }));
  lines.forEach(([text, size, fill = INK], i) => s.push(textShape(W / 2, 86 + i * 26, text, { size, fill })));
}

function door(s, rng, sign) {
  s.push(rough(rng, 104, 78, 84, 112, { fill: WOOD }), circle(176, 136, 4, { fill: GOLD, sw: 1.6 }));
  s.push(rough(rng, 96, 58, 100, 22, { fill: CARD, sw: 2 }), textShape(146, 74, sign, { size: 12 }));
}

const turned = (shape, turn) => ({ ...shape, attrs: { ...shape.attrs, transform: turn } });

export const STATUS_DRAW = {
  transfer(s, c, rng) {
    scene(s, '301', 'for good');
    poster(s, rng, [['TRANSFERRED TO', 11, FADED], ['THE WEST END', 22], ['from tonight', 12, RED]]);
    s.push(path('M88 184h112l-14-11m14 11-14 11', { stroke: RED, sw: 4 }));
  },
  touring(s, c, rng) {
    scene(s, '302', 'keep the old address');
    poster(s, rng, [['THIS WEEK', 11, FADED], ['ON TOUR', 24], ['back soon', 12, RED]]);
    s.push(path('M100 170q50-18 100 0l-12-8m12 8-13 5M200 184q-50 18-100 0l12 8m-12-8 13-5', { stroke: RED, sw: 3 }));
  },
  longrun(s, c, rng) {
    scene(s, '304', 'not a word changed');
    for (const [x, label] of [[36, 'LAST NIGHT'], [170, 'TONIGHT']]) {
      s.push(rough(rng, x, 62, 94, 128, { fill: CARD, sw: 2.4 }), textShape(x + 47, 82, label, { size: 11, fill: FADED }));
      for (let i = 0; i < 5; i += 1) s.push(line(x + 12, 102 + i * 18, x + 82 - (i % 2) * 20, 102 + i * 18, { sw: 2 }));
    }
    s.push(textShape(W / 2, 140, '=', { size: 34, fill: RED }));
  },
  garbled(s, c, rng) {
    scene(s, '400', 'nobody can read it');
    s.push(rough(rng, 66, 62, 168, 128, { fill: CARD }), textShape(W / 2, 84, 'CUE SHEET', { size: 12, fill: FADED }));
    s.push(path('M86 116c14-22 24 18 36-4s6-20 20 2 18 10 26-8 12 4 20 0M86 152c10-14 18 12 28-2s18-6 26 8 14-16 24-4 10 8 24-6', { sw: 2.4 }));
    s.push(textShape(212, 182, '?!', { size: 24, fill: RED }));
  },
  stagedoor(s, c, rng) {
    scene(s, '401', 'name, please?');
    door(s, rng, 'STAGE DOOR');
    s.push(rough(rng, 198, 124, 76, 54, { fill: CARD, sw: 2.4 }), textShape(236, 142, 'SIGN IN', { size: 11 }));
    for (let i = 0; i < 2; i += 1) s.push(line(208, 154 + i * 11, 264, 154 + i * 11, { stroke: FADED, sw: 1.4 }));
  },
  castonly(s, c, rng) {
    scene(s, '403', 'we know you. Still no.');
    door(s, rng, 'BACKSTAGE');
    for (const x of [62, 238]) s.push(line(x, 120, x, 192, { sw: 5 }), circle(x, 116, 7, { fill: GOLD, sw: 2 }));
    s.push(path('M62 124q88 50 176 0', { stroke: RED, sw: 6 }));
    s.push(rough(rng, 106, 150, 88, 28, { fill: CARD, sw: 2 }), textShape(W / 2, 170, 'CAST ONLY', { size: 14, fill: RED }));
  },
  houserules(s, c, rng) {
    scene(s, '405', 'wrong way in');
    s.push(rough(rng, 44, 62, 212, 122, { fill: CARD }), textShape(W / 2, 86, 'HOUSE RULES', { size: 15 }));
    s.push(path('M62 116l6 7 12-14', { stroke: '#2f7d4f', sw: 3.4 }), textShape(90, 122, 'GET: watch', { size: 14, anchor: 'start', font: 'mono' }));
    s.push(path('M64 146l14 14m0-14-14 14', { stroke: RED, sw: 3.4 }), textShape(90, 158, 'POST: climb on', { size: 14, anchor: 'start', font: 'mono' }));
  },
  cue(s, c, rng) {
    scene(s, '408', 'waiting for my cue');
    s.push(rough(rng, 58, 64, 70, 112, { fill: NIGHT }), circle(93, 94, 14, { fill: RED, sw: 2 }), circle(93, 144, 14, { fill: '#2b4a33', sw: 2 }));
    s.push(textShape(93, 192, 'CUE LIGHT', { size: 11, fill: FADED }));
    s.push(circle(206, 120, 48, { fill: CARD }), line(206, 120, 206, 86, { sw: 3 }), line(206, 120, 232, 134, { sw: 3 }));
    for (const [x, y] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) s.push(line(206 + x * 38, 120 + y * 38, 206 + x * 44, 120 + y * 44, { sw: 2.4 }));
  },
  bows(s, c, rng) {
    scene(s, '429', 'please wait a minute');
    s.push(textShape(W / 2, 80, 'CURTAIN CALLS TONIGHT', { size: 12, fill: FADED }));
    for (let g = 0; g < 4; g += 1) {
      const x = 52 + g * 54;
      for (let i = 0; i < 4; i += 1) s.push(line(x + i * 9, 96, x + i * 9, 136, { sw: 2.6 }));
      s.push(line(x - 6, 130, x + 33, 102, { stroke: RED, sw: 2.6 }));
    }
    s.push(rough(rng, 70, 154, 160, 32, { fill: CARD, sw: 2.2 }), textShape(W / 2, 175, 'Retry-After: 60', { size: 13, font: 'mono' }));
  },
  censor(s, c, rng) {
    scene(s, '451', 'no licence, no show');
    s.push(rough(rng, 62, 60, 176, 132, { fill: CARD }), textShape(W / 2, 78, "LORD CHAMBERLAIN'S OFFICE", { size: 10, fill: FADED }));
    for (let i = 0; i < 5; i += 1) s.push(line(80, 98 + i * 19, 220 - (i % 3) * 24, 98 + i * 19, { sw: 1.8 }));
    for (const y of [117, 155]) s.push(line(76, y, 206, y, { stroke: '#2f5aa8', sw: 6 }));
    const turn = 'rotate(-10 150 140)';
    s.push(turned({ tag: 'rect', attrs: { x: 70, y: 120, width: 160, height: 38, rx: 4, fill: 'none', stroke: RED, 'stroke-width': 3 } }, turn));
    s.push(turned(textShape(W / 2, 145, 'LICENCE REFUSED', { size: 14, fill: RED }), turn));
  },
  prompt(s, c, rng) {
    scene(s, '502', 'garbled on the way');
    s.push(path('M50 62h200v66h-92l-14 16-4-16h-90z', { fill: CARD, sw: 2.6 }));
    s.push(textShape(W / 2, 90, 'To bee oar', { size: 16 }), textShape(W / 2, 114, 'knot two bee?', { size: 16, fill: RED }));
    s.push(path('M94 190v-22q56-46 112 0v22z', { fill: '#3a281c', sw: 3 }), rough(rng, 84, 186, 132, 8, { fill: WOOD, sw: 2 }));
    s.push(circle(138, 176, 4, { fill: '#f2ead8', sw: 0 }), circle(162, 176, 4, { fill: '#f2ead8', sw: 0 }));
  },
  dark(s, c, rng) {
    scene(s, '503', 'closed for rehearsal');
    s.push(rough(rng, 36, 66, 132, 70, { fill: NIGHT }), textShape(102, 98, 'DARK', { size: 24, fill: '#f2ead8' }), textShape(102, 124, 'TONIGHT', { size: 13, fill: GOLD }));
    s.push(textShape(102, 166, 'Retry-After:', { size: 12, font: 'mono' }), textShape(102, 184, '86400', { size: 12, font: 'mono' }));
    // The ghost light: one bare bulb on a stand, left burning in an empty theatre.
    s.push(circle(222, 88, 26, { fill: '#ffe7a8', stroke: 'none', sw: 0 }), circle(222, 88, 13, { fill: '#fff6d8', stroke: GOLD, sw: 2 }));
    s.push(line(222, 102, 222, 184, { sw: 4 }), path('M198 192l24-8 24 8', { sw: 4 }));
  },
  bus(s, c, rng) {
    scene(s, '504', "the lead's bus is late");
    s.push(line(28, 176, 196, 176, { stroke: FADED, sw: 2 }), rough(rng, 36, 158, 34, 14, { fill: RED, sw: 1.6 }), circle(44, 174, 3, { fill: INK, sw: 0 }), circle(62, 174, 3, { fill: INK, sw: 0 }));
    s.push(rough(rng, 90, 70, 110, 66, { fill: CARD, sw: 2.4 }), textShape(145, 94, 'DUE  7:00', { size: 14, font: 'mono' }), textShape(145, 122, 'LATE', { size: 20, fill: RED }));
    s.push(line(240, 86, 240, 192, { sw: 4 }), circle(240, 74, 22, { fill: CARD }), textShape(240, 79, 'BUS', { size: 13 }));
  },
};
