// A ticket stub to keep: tonight's show at this address, drawn as an SVG file the visitor saves, in the same design as
// the ticket on /tickets. Built from DOM nodes and serialised, so the address only ever lands in text nodes.

import { morse } from './morse.js';
import { fnv1a } from './hash.js';

const NS = 'http://www.w3.org/2000/svg';

function node(parent, tag, attrs, text) {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  if (text !== undefined) el.textContent = text;
  parent.append(el);
  return el;
}

/** The seat is the address's: the same address always sits in the same seat. */
export function seatFor(path) {
  const h = fnv1a(`${path}#seat`);
  return { row: 'ABCDEFGHJKLMNPQRSTUVWXYZ'[h % 24], seat: String(1 + ((h >>> 8) % 40)).padStart(2, '0') };
}

/**
 * The stub as SVG text. `lines` holds the words, already in the reader's language:
 * { admit, show, when, path, playedAs, seat, word, site, performance }; performance may be empty.
 */
export function ticketSvg(lines) {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('xmlns', NS);
  svg.setAttribute('viewBox', '0 0 900 340');
  svg.setAttribute('width', '900');
  svg.setAttribute('height', '340');
  const serif = 'IM Fell English, Georgia, serif';
  const sans = 'system-ui, Segoe UI, Roboto, Noto Sans, Noto Sans Devanagari, sans-serif';
  const mono = 'ui-monospace, Menlo, Consolas, monospace';
  node(svg, 'rect', { width: 900, height: 340, rx: 22, fill: '#f2ead9' });
  node(svg, 'path', { d: 'M690 0H878a22 22 0 0 1 22 22V318a22 22 0 0 1-22 22H690Z', fill: '#8f1a2b' });
  node(svg, 'line', { x1: 690, y1: 14, x2: 690, y2: 326, stroke: '#f2ead9', 'stroke-width': 3, 'stroke-dasharray': '8 8' });
  node(svg, 'circle', { cx: 690, cy: 0, r: 16, fill: '#12090c' });
  node(svg, 'circle', { cx: 690, cy: 340, r: 16, fill: '#12090c' });
  // Spaced capitals in Latin script only: letter-spacing splits Devanagari conjuncts (as the site's CSS also avoids).
  const spaced = /[\u0900-\u097f]/.test(lines.admit) ? 0 : 7;
  node(svg, 'text', { x: 48, y: 72, fill: '#a3201c', 'font-family': sans, 'font-size': 24, 'font-weight': 800, 'letter-spacing': spaced }, lines.admit);
  node(svg, 'text', { x: 46, y: 132, fill: '#1f1a17', 'font-family': serif, 'font-size': 52 }, lines.show);
  node(svg, 'text', { x: 48, y: 174, fill: '#4f463e', 'font-family': sans, 'font-size': 19, 'font-weight': 600 }, lines.when);
  node(svg, 'text', { x: 48, y: 222, fill: '#1f1a17', 'font-family': mono, 'font-size': 27, 'font-weight': 700 }, lines.path);
  node(svg, 'text', { x: 48, y: 258, fill: '#4f463e', 'font-family': serif, 'font-size': 22, 'font-style': 'italic' }, lines.playedAs);
  // The way out along the foot of the ticket, in the ghost light's Morse.
  let x = 48;
  for (const ch of lines.word) {
    for (const sym of morse(ch)) {
      if (sym === '-') node(svg, 'rect', { x, y: 293, width: 18, height: 6, rx: 3, fill: '#ff5c61' });
      else node(svg, 'circle', { cx: x + 3, cy: 296, r: 3.2, fill: '#ff5c61' });
      x += sym === '-' ? 24 : 12;
    }
    x += 14;
  }
  node(svg, 'text', { x: x + 8, y: 302, fill: '#a3201c', 'font-family': mono, 'font-size': 18, 'font-weight': 700 }, lines.word);
  node(svg, 'text', { x: 795, y: 168, fill: '#f2ead9', 'font-family': serif, 'font-size': 76, 'text-anchor': 'middle' }, '404');
  node(svg, 'text', { x: 795, y: 214, fill: '#f2ead9', 'font-family': mono, 'font-size': 17, 'font-weight': 700, 'text-anchor': 'middle' }, lines.seat);
  if (lines.performance) node(svg, 'text', { x: 795, y: 252, fill: '#f2ead9', 'font-family': mono, 'font-size': 13, 'font-weight': 700, 'text-anchor': 'middle' }, lines.performance);
  node(svg, 'text', { x: 795, y: 304, fill: '#f2ead9', 'font-family': sans, 'font-size': 13, 'text-anchor': 'middle', opacity: 0.85 }, lines.site);
  return new XMLSerializer().serializeToString(svg);
}

/** Hand the visitor the file to save. */
export function saveTicket(svgText, filename) {
  const url = URL.createObjectURL(new Blob([svgText], { type: 'image/svg+xml' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: filename });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
