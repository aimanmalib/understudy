// The clue in "Find the understudy" (src/hunt.js): wherever the understudy hides, the letter your address lost is
// chalked on the boards nearby ("/tickts": an e), so the typo itself shows the way, as in the rival entry Floor 404.
// With no lost letter, it is the first letter of the nearest real page ("t" for /tickets), or "/" for the home page.
// Only ever letters of the site's own page names: nothing typed in the address is drawn on the stage.
import { describeEdit } from './match.js';

export function draw(tag, attrs, ...kids) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const k in attrs) node.setAttribute(k, attrs[k]);
  node.append(...kids);
  return node;
}

/** What to chalk, and why it is that: { piece, why: 'lost' | 'swapped' | 'page', path }. */
export function lostPiece(verdict) {
  const { kind, info = {}, best } = verdict || {};
  if (kind === 'typo' || kind === 'typoWord') {
    const edit = kind === 'typo' ? { kind: info.edit, char: info.char, want: info.want, chars: info.chars } : describeEdit(info.word, info.target);
    const piece = { missing: edit.char, wrong: edit.want, transpose: edit.chars }[edit.kind];
    if (piece && /^[a-z0-9]{1,2}$/i.test(piece)) return { piece, why: edit.kind === 'transpose' ? 'swapped' : 'lost', path: best };
  }
  const path = best && /^\/[a-z0-9]/i.test(best) ? best : '/';
  return { piece: path === '/' ? '/' : path[1], why: 'page', path };
}

/** The chalk mark: the letters, underlined by hand. Drawn twice (see hunt.js), so it is made fresh each time. */
export const chalkMark = (piece) => draw('g', { class: 'hunt-chalk' },
  draw('text', { class: 'mk', y: 9, 'text-anchor': 'middle' }, piece),
  draw('path', { d: 'M-19 18q19 6 38-2', fill: 'none' }));
