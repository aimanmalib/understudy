// The drawing on the cardboard: a list of SVG shapes for each costume, in marker. Pure data (no DOM), so it can be
// tested in Node; stage.js turns the list into elements. Text from the address only ever lands in a text node.
// The drawings themselves live in draw-ordinary.js, draw-secret.js and draw-status.js; the marker kit in shapes.js.

import { seeded } from '../hash.js';
import { W, H, FADED, BOX_PRINT, textShape, tape } from './shapes.js';
import { ORDINARY_DRAW } from './draw-ordinary.js';
import { SECRET_DRAW } from './draw-secret.js';
import { STATUS_DRAW } from './draw-status.js';

export { W, H, fitTitle } from './shapes.js';

const DRAW = { ...ORDINARY_DRAW, ...SECRET_DRAW, ...STATUS_DRAW };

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
