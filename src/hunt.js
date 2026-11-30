// Find the understudy. When the house lights go down between scenes, understudies hide; that is what they do. The
// visitor sweeps a follow-spot over the dark stage (pointer, finger, or the arrow keys on the follow-spot control in
// the prompt book), reads warmer or colder in words, and finds it by looking there (click, tap, Enter) or by holding
// the light on it. The letter the address lost is chalked on the boards beside it (src/hunt-clue.js), faintly, and said
// in words when the light is on it. Optional, and undone when the round ends: the stage keeps its lights, the actor its place.
// Later rounds of a visit are harder, never unfair: from the second, a light that comes close and moves on makes it slip
// away once (as the hunted page in the rival Insert Disk 404 runs); from the third, it shows only in the middle of the
// light; and misses, or time, make the chalk grow, then turn to glow tape that shows in the dark (as Floor 404's clues grow).
import { addBeats } from './beats.js';
import { prefersReducedMotion, fitOnBoard } from './stage-kit.js';
import { draw, lostPiece, chalkMark } from './hunt-clue.js';

const SPOT = 80; // the follow-spot's radius, in stage units (the stage is 960 × 640)
const HIT = 62; // how near the middle of the spot must be to the face
const STEP = 40; // one press of an arrow key (three with Shift)
const DWELL_MS = 800;
const SAY_GAP_MS = 1100; // hints reach a screen reader at most this often
// Where it hides: [name, x, y of its chin, size, the part of the picture drawn in front of it, x, y of the chalk beside
// it]. Behind the EXIT sign is measured when the round starts: just under the sign, wherever it is, so a click on the
// face never follows its link. Each chalk mark is nearer its own hiding place than any other.
const PLACES = [
  ['easel', 792, 398, 1.25, '#easel', 792, 328],
  ['ghostLight', 250, 410, 1.3, '#ghostlight', 190, 404],
  ['leftWing', 80, 232, 1.3, 'rect[fill="url(#g-pillar)"]', 104, 150],
  ['rightWing', 876, 348, 1.3, 'rect[fill="url(#g-pillar)"]', 926, 304],
  ['moon', 186, 236, 1, '#moon-body', 254, 222],
  ['trees', 728, 440, 1.15, '.old-set', 670, 472],
  ['lip', 430, 612, 1.2, 'rect[y="600"]', 494, 588],
  ['seats', 300, 622, 1.2, '#seats', 236, 630],
  ['exit', 0, 0, 1.1, '#onair', 0, 0],
];
const CHALK_SEEN = 70; // the chalk is in the light when the middle of the spot is this near it
const GROW_AT = [3, 6]; // misses before the chalk is drawn bigger, then marked in glow tape
const GROW_MS = 20000; // or this long without finding it
const QUIET = 0.75; // from the third round its tell (the light on its face, the warm words) reaches only this far
const LEVELS = [[150, 'hot'], [300, 'warm'], [480, 'cool'], [1e9, 'cold']];
const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

addBeats({ huntFound: ['hunt.foundDir', 'hunt.foundLine'], huntGaveUp: ['hunt.gaveUpDir', 'hunt.gaveUpLine'] });

const make = (tag, className, props) => Object.assign(document.createElement(tag), { className, ...props });

export function wireHunt({ i18n, t, memory, sound, state, stage, remember, verdict, $ }) {
  const box = $('play-hunt');
  const svg = stage?.querySelector('svg');
  if (!box || !svg) return;
  const clue = lostPiece(verdict);

  // ---- The play box in the prompt book. The follow-spot control takes the arrow keys while it has focus
  // (role=application, so a screen reader lets the keys through); Enter or Space looks where it points.
  const intro = make('p', 'hunt__text');
  const startBtn = make('button', 'btn', { type: 'button' });
  const control = make('div', 'btn', { tabIndex: 0 });
  const name = make('span', '');
  const keys = make('span', 'hunt__keys', { textContent: '← ↑ ↓ →' });
  keys.setAttribute('aria-hidden', 'true');
  control.append(make('span', 'hunt__dot'), name, keys);
  control.setAttribute('role', 'application');
  control.setAttribute('aria-describedby', 'hunt-help');
  const giveUpBtn = make('button', 'btn btn--quiet', { type: 'button' });
  const help = make('p', 'hunt__text', { id: 'hunt-help' });
  const clueLine = make('p', 'hunt__text hunt__clue');
  const hint = make('p', 'hunt__hint');
  const result = make('p', 'hunt__result', { tabIndex: -1 });
  const row = make('div', 'hunt__row');
  row.append(startBtn, control, giveUpBtn);
  box.append(intro, row, clueLine, help, hint, result);

  // ---- The round. On the stage: the dark with a hole for the spot, the ghost light's bulb (it never goes out), the
  // hint in the air, the understudy's face peeking out from behind something, and the chalk beside it: plain in the
  // light, and a faint copy over the dark (chalk catches what little light there is).
  let hiding = null; // the face, while a round is on
  let layer, spot, cue, place, tx, ty, at, dwell, level, near, onChalk, chalkAt, chalks, exitAt, outcome, spots;
  let round = 0;
  let tell, slipped, close, misses, grown, growTimer;
  let last = '';
  let x = 480;
  let y = 300;
  let saidAt = 0;
  let sayTimer;

  function say(text, now) {
    clearTimeout(sayTimer);
    if (now) saidAt = 0;
    sayTimer = setTimeout(() => {
      saidAt = Date.now();
      $('announcer').textContent = text;
    }, Math.max(0, saidAt + SAY_GAP_MS - Date.now()));
  }

  function toStage(px, py) {
    const m = svg.getScreenCTM();
    const p = m && new DOMPoint(px, py).matrixTransform(m.inverse());
    return p && [p.x, p.y];
  }

  // The hiding place nearest the middle of the spot, if the spot is over one: "The spot is behind the easel."
  function nearest() {
    let best = '';
    let bestD = 130;
    for (const [n, px, py, size] of PLACES) {
      const d = n === 'exit' ? (exitAt ? Math.hypot(x - exitAt[0], y - exitAt[1]) : 1e9) : Math.hypot(x - px, y - py + 15 * size);
      if (d < bestD) [best, bestD] = [n, d];
    }
    return best;
  }

  const words = () => [t(`hunt.${level}`), near && t('hunt.looking', { place: t(`hunt.places.${near}`) }),
    onChalk && t('hunt.chalkHere', { piece: clue.piece }), grown > 1 && t('hunt.glowTape', { place: t(`hunt.places.${place}`) })]
    .filter(Boolean).join(' ');
  const clueText = () => [round > 1 && t(round > 2 ? 'hunt.round3' : 'hunt.round2', { n: round }),
    t(`hunt.clue.${clue.why}`, { piece: clue.piece, path: clue.path })].filter(Boolean).join(' ');

  function showHint(announce, before = '') {
    const text = before + words();
    hint.textContent = text;
    cue.textContent = t(`hunt.${level}`);
    cue.removeAttribute('textLength');
    fitOnBoard([[cue, 900]]);
    if (announce) say(text, before);
  }

  function move(nx, ny, quiet) {
    if (!hiding) return;
    x = Math.max(10, Math.min(950, nx));
    y = Math.max(10, Math.min(630, ny));
    spot.setAttribute('transform', `translate(${x} ${y})`);
    const d = Math.hypot(x - tx, y - ty);
    // Came close and moved on, from the second round: it slips away, once.
    if (round > 1 && !slipped && d <= LEVELS[0][0] * tell) close = true;
    else if (close && !slipped && d > LEVELS[1][0] * tell) return slip();
    // Out of the light the understudy is a shade paler than the dark; in it, plain to see.
    hiding.classList.toggle('is-lit', d < (SPOT + 24) * tell);
    const lv = LEVELS.find(([max]) => d <= max * tell)[1];
    const nr = nearest();
    const ch = Math.hypot(x - chalkAt[0], y - chalkAt[1]) < CHALK_SEEN * (grown ? 1.4 : 1);
    if (lv !== level || nr !== near || ch !== onChalk) {
      level = lv;
      near = nr;
      onChalk = ch;
      showHint(!quiet);
    }
    if (d > HIT) dwell = clearTimeout(dwell);
    else dwell ||= setTimeout(end, DWELL_MS);
  }

  function look() {
    if (!hiding) return;
    if (Math.hypot(x - tx, y - ty) <= HIT) return end();
    misses += 1;
    showHint(true, `${t('hunt.miss')} ${GROW_AT.includes(misses) ? grow() : ''}`);
  }

  // Hide (or slip away to) a place: the face behind its part of the picture, the chalk beside it.
  function hide([n, hx, hy, size, before, cx, cy]) {
    place = n;
    tx = hx;
    ty = hy - 15 * size;
    chalkAt = [cx, cy];
    hiding.setAttribute('transform', `translate(${hx} ${hy}) scale(${size})`);
    svg.querySelector(before).before(hiding);
    drawChalk();
  }

  const drawChalk = () => chalks.forEach((c) => c.setAttribute('transform', `translate(${chalkAt[0]} ${chalkAt[1]}) rotate(-7) scale(${grown ? 1.4 : 1})`));

  // To one of the three places furthest from the light, with a rustle and a word.
  function slip() {
    slipped = true;
    const far = spots.filter(([n]) => n !== place).sort((a, b) => Math.hypot(x - b[1], y - b[2]) - Math.hypot(x - a[1], y - a[2])).slice(0, 3);
    hide(far[Math.floor(Math.random() * far.length)]);
    dwell = clearTimeout(dwell);
    sound.play('rustle');
    level = null;
    move(x, y, true);
    showHint(true, `${t('hunt.moved')} `);
  }

  // The clue grows: bigger chalk, then glow tape that shows in the dark (and its place in words). Returns what to say.
  function grow() {
    clearTimeout(growTimer);
    if (!hiding || grown > 1) return '';
    grown += 1;
    for (const c of chalks) c.classList.add(grown > 1 ? 'is-glow' : 'is-big');
    drawChalk();
    if (grown < 2) growTimer = setTimeout(() => showHint(true, grow()), GROW_MS);
    return grown > 1 ? '' : `${t('hunt.bigger')} `;
  }

  function render() {
    const on = Boolean(hiding);
    intro.textContent = t('hunt.intro');
    startBtn.textContent = t(outcome ? 'hunt.again' : 'hunt.start');
    name.textContent = t('hunt.spot');
    control.setAttribute('aria-label', t('hunt.spot'));
    giveUpBtn.textContent = t('hunt.giveUp');
    help.textContent = t('hunt.help');
    clueLine.textContent = clueText();
    intro.hidden = startBtn.hidden = on;
    control.hidden = giveUpBtn.hidden = help.hidden = clueLine.hidden = hint.hidden = !on;
    result.hidden = on || !outcome;
    if (outcome) result.textContent = resultText(...outcome);
    if (on) showHint();
  }

  // "Found behind the easel, in 4 seconds. Your best: 3 seconds." The best is this visitor's, kept in this browser.
  function resultText(gaveUp, where, seconds, best) {
    const time = (n) => t(n === 1 ? 'hunt.secondsOne' : 'hunt.secondsMany', { n }); // "in 1 second", not "1 seconds"
    const text = t(gaveUp ? 'hunt.revealed' : 'hunt.found', { place: t(`hunt.places.${where}`), seconds: time(seconds) });
    if (gaveUp) return text;
    return `${text} ${best ? t(seconds < best ? 'hunt.newBest' : 'hunt.best', { best: time(best) }) : t('hunt.firstBest')}`;
  }

  function start() {
    if (hiding || !state.open) return;
    const sign = $('exit-sign').getBoundingClientRect();
    const below = sign.width ? toStage(sign.left + sign.width / 2, sign.bottom) : null;
    exitAt = below && [below[0], below[1] + 18];
    const fallen = $('moon-body').classList.contains('is-fallen');
    spots = PLACES.filter(([n]) => !(n === 'moon' && fallen) && !(n === 'exit' && !below))
      .map((p) => (p[0] === 'exit' ? ['exit', below[0], below[1] + 34, p[3], p[4], below[0] - 62, below[1] + 30] : p));
    const open = spots.filter(([n]) => n !== last);
    round += 1;
    tell = round > 2 ? QUIET : 1;
    slipped = close = false;
    misses = grown = 0;
    chalks = [chalkMark(clue.piece), chalkMark(clue.piece)];
    hiding = draw('g', { class: 'hunt-hider' },
      draw('path', { d: 'M-22-4c0-16 9-26 22-26s22 10 22 26v4h-44z', fill: 'url(#g-ghost)' }),
      draw('ellipse', { cx: -8, cy: -15, rx: 2.8, ry: 4.4, fill: '#1d1613' }),
      draw('ellipse', { cx: 8, cy: -15, rx: 2.8, ry: 4.4, fill: '#1d1613' }));
    hide(open[Math.floor(Math.random() * open.length)]);
    // The dark is one enormous ring around the spot (its inner edge is the edge of the light, crisp like a real
    // follow-spot's), with a faint rim of light just inside it.
    spot = draw('g', { fill: 'none' }, draw('circle', { r: SPOT + 1200, stroke: '#030202', 'stroke-opacity': 0.94, 'stroke-width': 2400 }),
      draw('circle', { r: SPOT - 3, stroke: '#ffe6ad', 'stroke-opacity': 0.3, 'stroke-width': 6 }));
    cue = draw('text', { class: 'hunt-cue', x: 480, y: 128, 'text-anchor': 'middle' });
    layer = draw('g', { class: 'hunt-layer' }, spot, chalks[1], draw('circle', { cx: 250, cy: 388, r: 8, fill: '#fff6dc', opacity: 0.6 }), cue);
    svg.querySelector('.blackout').before(chalks[0], layer);
    const hadFocus = box.contains(document.activeElement);
    at = performance.now();
    level = near = onChalk = outcome = null;
    stage.classList.add('is-hunting');
    move(480, 300, true);
    render();
    say(`${t('hunt.dark')} ${clueText()} ${words()}`, true);
    growTimer = setTimeout(() => showHint(true, grow()), GROW_MS);
    sound.play('rustle');
    if (hadFocus) control.focus({ preventScroll: true });
    const r = stage.getBoundingClientRect();
    if (r.top < 0 || r.bottom > innerHeight) stage.scrollIntoView({ block: 'nearest', behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  }

  // Found (or given up): the spot settles on the face, the lights come up, and the understudy is back in its costume,
  // bowing. Everything added for the round is taken away again.
  function end(gaveUp) {
    const face = hiding;
    const done = layer;
    if (!face) return;
    clearTimeout(dwell);
    clearTimeout(growTimer);
    hiding = dwell = null;
    last = place;
    outcome = [gaveUp, place, Math.max(1, Math.round((performance.now() - at) / 1000))];
    if (!gaveUp) {
      const best = memory?.load().huntBest ?? null;
      if (!best || outcome[2] < best) memory?.set('huntBest', outcome[2]);
      outcome.push(best);
    }
    spot.setAttribute('transform', `translate(${tx} ${ty})`);
    face.classList.add('is-lit');
    cue.textContent = '';
    done.classList.add('is-up');
    const still = prefersReducedMotion();
    const marks = chalks;
    setTimeout(() => {
      done.remove();
      face.remove();
      marks[0].remove();
      if (hiding) return; // played again before the lights were fully up
      stage.classList.remove('is-hunting');
      if (still) return;
      stage.classList.add('hunt-bow');
      setTimeout(() => stage.classList.remove('hunt-bow'), 1300);
    }, still ? 0 : 1100);
    const hadFocus = box.contains(document.activeElement);
    render();
    if (hadFocus) result.focus({ preventScroll: true });
    if (gaveUp) {
      remember('huntGaveUp');
    } else {
      if (!state.events.includes('huntFound')) state.beatParams = { ...state.beatParams, huntSeconds: t(outcome[2] === 1 ? 'hunt.secondsOne' : 'hunt.secondsMany', { n: outcome[2] }) };
      remember('huntFound');
      sound.play('applause');
    }
    say(result.textContent, true);
  }

  // ---- Wire up: the pointer or a finger on the stage, the keys on the follow-spot control, the buttons.
  const pointAt = (e) => {
    const p = hiding && toStage(e.clientX, e.clientY);
    if (p) move(...p);
  };
  svg.addEventListener('pointermove', pointAt);
  svg.addEventListener('pointerdown', pointAt);
  svg.addEventListener('click', (e) => {
    pointAt(e);
    look();
  });
  control.addEventListener('keydown', (e) => {
    const dir = ARROWS[e.key];
    const step = STEP * (e.shiftKey ? 3 : 1);
    if (dir) move(x + dir[0] * step, y + dir[1] * step);
    else if (e.key === 'Enter' || e.key === ' ') look();
    else if (e.key === 'Escape') {
      e.stopPropagation(); // leaving the game, not pulling the costume off (the stage's own Escape)
      end(true);
    } else return;
    e.preventDefault();
  });
  control.addEventListener('click', look);
  startBtn.addEventListener('click', start);
  giveUpBtn.addEventListener('click', () => end(true));
  i18n.onChange(render);
  render();
}
