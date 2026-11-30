// Find the understudy. When the house lights go down between scenes, understudies hide; that is what they do. The
// visitor sweeps a follow-spot over the dark stage (pointer, finger, or the arrow keys on the follow-spot control in
// the prompt book), reads warmer/colder in words, and finds it by looking there (click, tap, Enter) or by holding the
// light on it. Optional, and undone when the round ends: the stage keeps its own lights and the actor its place.
import { addBeats } from './beats.js';
import { prefersReducedMotion, fitOnBoard } from './stage-kit.js';

const NS = 'http://www.w3.org/2000/svg';
const SPOT = 80; // the follow-spot's radius, in stage units (the stage is 960 × 640)
const HIT = 62; // how near the middle of the spot must be to the face
const STEP = 40; // one press of an arrow key (three with Shift)
const DWELL_MS = 800;
const SAY_GAP_MS = 1100; // hints reach a screen reader at most this often
// Where it hides: [name, x, y of its chin, size, the part of the picture drawn in front of it].
const PLACES = [
  ['easel', 792, 398, 1.25, '#easel'],
  ['ghostLight', 250, 410, 1.3, '#ghostlight'],
  ['leftWing', 80, 232, 1.3, 'rect[fill="url(#g-pillar)"]'],
  ['rightWing', 876, 348, 1.3, 'rect[fill="url(#g-pillar)"]'],
  ['moon', 186, 236, 1, '#moon-body'],
  ['trees', 728, 440, 1.15, '.old-set'],
  ['lip', 430, 612, 1.2, 'rect[y="600"]'],
  ['seats', 300, 622, 1.2, '#seats'],
  ['exit', 0, 0, 1.1, '#onair'],
];
const LEVELS = [[150, 'hot'], [300, 'warm'], [480, 'cool'], [Infinity, 'cold']];

addBeats({ huntFound: ['hunt.foundDir', 'hunt.foundLine'], huntGaveUp: ['hunt.gaveUpDir', 'hunt.gaveUpLine'] });

function shape(tag, attrs = {}) {
  const node = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  return node;
}

function el(tag, className, parent, attrs = {}) {
  const node = Object.assign(document.createElement(tag), { className }, attrs);
  parent.append(node);
  return node;
}

export function wireHunt({ i18n, t, sound, state, stage, remember, $ }) {
  const box = $('play-hunt');
  const svg = stage?.querySelector('svg');
  if (!box || !svg) return;

  // ---- The play box in the prompt book.
  const intro = el('p', 'hunt__text', box);
  const row = el('div', 'hunt__row', box);
  const startBtn = el('button', 'btn hunt__start', row, { type: 'button' });
  // The follow-spot control: the arrow keys move the light while it has focus (role=application, so a screen reader
  // lets the keys through), Enter or Space looks where it points.
  const control = el('div', 'btn hunt__spot', row, { tabIndex: 0, hidden: true });
  control.setAttribute('role', 'application');
  control.setAttribute('aria-describedby', 'hunt-help');
  el('span', 'hunt__dot', control).setAttribute('aria-hidden', 'true');
  const controlName = el('span', '', control);
  el('span', 'hunt__keys', control, { textContent: '← ↑ ↓ →' }).setAttribute('aria-hidden', 'true');
  const giveUpBtn = el('button', 'btn btn--quiet', row, { type: 'button', hidden: true });
  const help = el('p', 'hunt__text', box, { id: 'hunt-help', hidden: true });
  const hint = el('p', 'hunt__hint', box, { hidden: true });
  const result = el('p', 'hunt__result', box, { tabIndex: -1, hidden: true });

  // ---- On the stage: the dark with a hole for the spot, the ghost light's bulb, and the hints, chalked in the air.
  let layer = null;
  let spotNode = null;
  let cue = null;
  let round = null; // { name, tx, ty, hider, at, dwell, level, near }
  let lastPlace = '';
  let outcome = null; // { gaveUp, name, seconds }
  let pos = [480, 300];
  let saidAt = 0;
  let sayTimer = 0;

  function say(text) {
    clearTimeout(sayTimer);
    const write = () => { saidAt = Date.now(); $('announcer').textContent = text; };
    const wait = saidAt + SAY_GAP_MS - Date.now();
    if (wait <= 0) write();
    else sayTimer = setTimeout(write, wait);
  }

  function toStage(x, y) {
    const m = svg.getScreenCTM();
    if (!m) return null;
    const p = new DOMPoint(x, y).matrixTransform(m.inverse());
    return [p.x, p.y];
  }

  function buildLayer() {
    if (!$('hunt-dark')) {
      const grad = shape('radialGradient', { id: 'hunt-dark' });
      for (const [o, a] of [[0, 0], [SPOT / 1300, 0], [(SPOT + 34) / 1300, 0.94], [1, 0.94]]) {
        grad.append(shape('stop', { offset: o.toFixed(4), 'stop-color': '#030202', 'stop-opacity': a }));
      }
      svg.querySelector('defs').append(grad);
    }
    layer = shape('g', { class: 'hunt-layer', id: 'hunt-layer' });
    spotNode = shape('g', { class: 'hunt-spot' });
    spotNode.append(shape('circle', { r: 1300, fill: 'url(#hunt-dark)' }),
      shape('circle', { r: SPOT - 6, fill: 'none', stroke: '#ffe6ad', 'stroke-opacity': 0.3, 'stroke-width': 2 }));
    cue = shape('text', { class: 'hunt-cue', x: 480, y: 128, 'text-anchor': 'middle' });
    layer.append(spotNode, shape('circle', { cx: 250, cy: 388, r: 8, fill: '#fff6dc', opacity: 0.6 }), cue);
    svg.insertBefore(layer, svg.querySelector('.blackout'));
  }

  function hider(x, y, size) {
    const g = shape('g', { class: 'hunt-hider', transform: `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${size})` });
    g.append(shape('path', { d: 'M-22-4c0-16 9-26 22-26s22 10 22 26v4h-44z', fill: 'url(#g-ghost)' }),
      shape('ellipse', { cx: -8, cy: -15, rx: 2.8, ry: 4.4, fill: '#1d1613' }),
      shape('ellipse', { cx: 8, cy: -15, rx: 2.8, ry: 4.4, fill: '#1d1613' }));
    return g;
  }

  // The hiding place nearest the middle of the spot, if the spot is over one: "The spot is behind the easel."
  function nearPlace() {
    let best = '';
    let bestD = 130;
    for (const [name, x, y, size] of PLACES) {
      const [px, py] = name === 'exit' ? round.exit || [-999, -999] : [x, y - 15 * size];
      const d = Math.hypot(pos[0] - px, pos[1] - py);
      if (d < bestD) [best, bestD] = [name, d];
    }
    return best;
  }

  function hintText() {
    const words = t(`hunt.${round.level}`);
    return round.near ? `${words} ${t('hunt.looking', { place: t(`hunt.places.${round.near}`) })}` : words;
  }

  function showHint(announce) {
    const text = hintText();
    hint.textContent = text;
    cue.textContent = t(`hunt.${round.level}`);
    cue.removeAttribute('textLength');
    fitOnBoard([[cue, 900]]);
    if (announce) say(text);
  }

  function move(x, y, quiet) {
    if (!round) return;
    pos = [Math.max(10, Math.min(950, x)), Math.max(10, Math.min(630, y))];
    spotNode.setAttribute('transform', `translate(${pos[0].toFixed(1)} ${pos[1].toFixed(1)})`);
    const d = Math.hypot(pos[0] - round.tx, pos[1] - round.ty);
    // Out of the light, the understudy is a shade paler than the dark; in it, plain to see.
    round.hider.style.setProperty('opacity', d < SPOT + 24 ? '1' : '0.25');
    const level = LEVELS.find(([max]) => d <= max)[1];
    const near = nearPlace();
    if (level !== round.level || near !== round.near) {
      round.level = level;
      round.near = near;
      showHint(!quiet);
    }
    if (d <= HIT) round.dwell ||= setTimeout(() => end(false), DWELL_MS);
    else {
      clearTimeout(round.dwell);
      round.dwell = 0;
    }
  }

  function look() {
    if (!round) return;
    if (Math.hypot(pos[0] - round.tx, pos[1] - round.ty) <= HIT) {
      end(false);
      return;
    }
    const text = `${t('hunt.miss')} ${hintText()}`;
    hint.textContent = text;
    saidAt = 0;
    say(text);
  }

  function render() {
    const on = Boolean(round);
    intro.textContent = t('hunt.intro');
    intro.hidden = on;
    startBtn.textContent = t(outcome ? 'hunt.again' : 'hunt.start');
    startBtn.hidden = on;
    controlName.textContent = t('hunt.spot');
    control.setAttribute('aria-label', t('hunt.spot'));
    giveUpBtn.textContent = t('hunt.giveUp');
    help.textContent = t('hunt.help');
    for (const node of [control, giveUpBtn, help, hint]) node.hidden = !on;
    result.hidden = on || !outcome;
    if (outcome) {
      const place = t(`hunt.places.${outcome.name}`);
      result.textContent = outcome.gaveUp ? t('hunt.revealed', { place }) : t('hunt.found', { place, seconds: outcome.seconds });
    }
    if (on) showHint(false);
  }

  function start() {
    if (round || !state.open) return;
    const fallen = $('moon-body')?.classList.contains('is-fallen');
    const sign = $('exit-sign')?.getBoundingClientRect();
    const below = sign && sign.width ? toStage(sign.left + sign.width / 2, sign.bottom) : null;
    const places = PLACES.filter(([name]) => name !== lastPlace && !(name === 'moon' && fallen) && !(name === 'exit' && !below));
    let [name, x, y, size, before] = places[Math.floor(Math.random() * places.length)];
    // Behind the EXIT sign: just under wherever the sign is, so a click on the face never follows the sign's link.
    if (name === 'exit') [x, y] = [below[0], below[1] + 34];
    lastPlace = name;
    const node = hider(x, y, size);
    const ref = svg.querySelector(before);
    ref.parentNode.insertBefore(node, ref);
    buildLayer();
    const hadFocus = box.contains(document.activeElement);
    round = { name, tx: x, ty: y - 15 * size, hider: node, at: performance.now(), dwell: 0, level: '', near: '', exit: name === 'exit' ? [x, y - 15 * size] : below && [below[0], below[1] + 18] };
    stage.classList.add('is-hunting');
    outcome = null;
    move(480, 300, true);
    render();
    saidAt = 0;
    say(`${t('hunt.dark')} ${hintText()}`);
    sound.play('rustle');
    if (hadFocus) control.focus({ preventScroll: true });
    const r = stage.getBoundingClientRect();
    if (r.top < 0 || r.bottom > innerHeight) stage.scrollIntoView({ block: 'nearest', behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  }

  // Found (or given up): the spot settles on the hiding place, the lights come up, and the understudy is back in its
  // costume, bowing. Everything added for the round is taken away again.
  function end(gaveUp) {
    const r = round;
    if (!r) return;
    clearTimeout(r.dwell);
    clearTimeout(sayTimer);
    round = null;
    const seconds = Math.max(1, Math.round((performance.now() - r.at) / 1000));
    outcome = { gaveUp, name: r.name, seconds };
    pos = [r.tx, r.ty];
    spotNode.setAttribute('transform', `translate(${r.tx.toFixed(1)} ${r.ty.toFixed(1)})`);
    r.hider.style.setProperty('opacity', '1');
    cue.textContent = '';
    const still = prefersReducedMotion();
    const done = layer;
    done.classList.add('is-up');
    setTimeout(() => {
      done.remove();
      r.hider.remove();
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
      if (!state.events.includes('huntFound')) state.beatParams = { ...state.beatParams, huntSeconds: seconds };
      remember('huntFound');
      sound.play('applause');
    }
    saidAt = 0;
    say(result.textContent);
  }

  // ---- Wire up: the pointer or a finger on the stage, the keys on the follow-spot control, the buttons.
  const pointAt = (e) => {
    const p = round && toStage(e.clientX, e.clientY);
    if (p) move(...p);
  };
  svg.addEventListener('pointermove', pointAt);
  svg.addEventListener('pointerdown', pointAt);
  svg.addEventListener('click', (e) => {
    if (!round) return;
    pointAt(e);
    look();
  });
  const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  control.addEventListener('keydown', (e) => {
    const dir = ARROWS[e.key];
    if (dir) {
      e.preventDefault();
      const step = STEP * (e.shiftKey ? 3 : 1);
      move(pos[0] + dir[0] * step, pos[1] + dir[1] * step);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      look();
    }
  });
  control.addEventListener('click', look);
  startBtn.addEventListener('click', start);
  giveUpBtn.addEventListener('click', () => end(true));
  i18n.onChange(render);
  render();
}
