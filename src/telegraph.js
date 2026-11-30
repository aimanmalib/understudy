// The telegraph key: after the show, tap Morse yourself on the station's old key. Held 300 ms or more is a dash, a
// shorter press a dot; a pause ends the letter, a longer one sends the word, printed on your own strip of tape. Name a
// page of the theatre and the ghost light taps it back and opens that stage door; S-O-S and it sends the way out once
// more; anything else, two blinks. Anyone who can't time presses can type the letters. The answer is always printed
// (and announced), so under reduced motion the light keeps still.

import routes from '../content/routes.json';
import { addBeats } from './beats.js';
import { morse, signalWord, timeline } from './morse.js';
import { UNIT_MS } from './signal.js';
import { prefersReducedMotion } from './stage-kit.js';

const DASH_MS = 300;
const LETTER_MS = 700;
const WORD_MS = 1500;
const MAX = 10; // letters on one strip of tape
const BLINKS = [{ on: 2, off: 2 }, { on: 2, off: 2 }];
const LETTERS = Object.fromEntries([...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map((ch) => [morse(ch), ch]));
const DOORS = routes.routes.map((r) => r.path).sort((a, b) => (a === '/') - (b === '/')); // Home last

addBeats({ telegraphTap: ['telegraph.beat', null] });

export function wireTelegraph({ t, $, i18n, sound, signal, stage, state, best, pageName, remember }) {
  const box = $('play-telegraph');
  const light = $('ghostlight');
  if (!box || !light) return;
  box.classList.add('tp');
  // An element; with a copy key, its text follows the language switch (the page re-applies every data-i18n).
  const el = (tag, className = '', key = '', props = {}) => {
    const node = Object.assign(document.createElement(tag), { className, ...props });
    if (key) node.textContent = t((node.dataset.i18n = `telegraph.${key}`));
    return node;
  };

  const key = el('button', 'tg-key', '', { type: 'button', id: 'tg-key' });
  key.append(el('span', 'tg-knob'), el('span', '', 'key'));
  key.setAttribute('aria-describedby', 'tg-how');
  const tape = el('p', 'tg-tape');
  tape.setAttribute('aria-hidden', 'true');
  const crib = el('details', 'tg-crib');
  const list = el('ul');
  crib.append(el('summary', '', 'crib'), list);
  for (const w of [...DOORS.map(signalWord), 'SOS']) {
    const li = el('li');
    li.append(el('b', '', '', { textContent: w }), ` ${[...w].map(morse).join(' ')}`);
    list.append(li);
  }
  const form = el('form', 'tg-type');
  const input = el('input', 'tp-input', '', { id: 'tg-word', autocomplete: 'off', spellcheck: false, maxLength: MAX });
  input.setAttribute('autocapitalize', 'characters');
  const row = el('div', 'tp-row');
  row.append(input, el('button', 'btn', 'send'));
  form.append(el('label', 'tp-label', 'type', { htmlFor: 'tg-word' }), row);
  const said = el('p', 'tp-said');
  said.setAttribute('role', 'status');
  box.append(el('h4', 'tp-h', 'title'), el('p', 'tp-p', 'how', { id: 'tg-how' }), key, tape, crib, form, said);

  let last = null;
  function write(msg, slots, path) {
    last = [msg, slots, path];
    said.replaceChildren(t(`telegraph.${msg}`, slots));
    if (path) said.append(' ', el('a', 'line__exit', '', { href: path, textContent: t('telegraph.door', { page: pageName(path) }) }));
  }
  i18n.onChange(() => last && write(...last));
  // The answer stays in sight: a new line in the script scrolls the prompt book up to it (side by side).
  function say(...args) {
    write(...args);
    said.scrollIntoView({ block: 'nearest' });
  }
  const words = () => new Intl.ListFormat(i18n.lang, { type: 'disjunction' }).format(DOORS.map(signalWord));

  // ---- The ghost light answers: the word in Morse at the signal's own pace (2.5 flashes a second at most), or two
  // slow blinks. The visitor has taken the key, so the light's own signal rests first. Never under reduced motion.
  let flick = 0;
  function rest() {
    clearTimeout(flick);
    light.classList.remove('is-signal-off');
    stage.classList.remove('is-signalling');
  }
  function flash(steps) {
    rest();
    if (prefersReducedMotion()) return;
    let i = 0;
    const next = () => {
      signal.settle();
      if (i >= steps.length || prefersReducedMotion()) return rest(); // "Pause motion" mid-word: the light keeps still
      const s = steps[i++];
      stage.classList.add('is-signalling');
      light.classList.remove('is-signal-off');
      if (!stage.classList.contains('is-dark')) sound.play('beep', (s.on * UNIT_MS) / 1000);
      flick = setTimeout(() => {
        light.classList.add('is-signal-off');
        flick = setTimeout(next, s.off * UNIT_MS);
      }, s.on * UNIT_MS);
      return undefined;
    };
    signal.settle();
    stage.classList.add('is-signalling');
    light.classList.add('is-signal-off');
    flick = setTimeout(next, UNIT_MS * 3);
  }

  function answer(word) {
    if (word === 'SOS') {
      rest();
      signal.again();
      remember('sos');
      return say('sos', {}, best);
    }
    const path = DOORS.find((p) => signalWord(p) === word);
    if (!path) {
      flash(BLINKS);
      return say(word.includes('?') ? 'garbled' : 'none', { word, words: words() });
    }
    flash(timeline(word));
    if (!state.events.includes('telegraphTap')) {
      state.beatParams = { ...state.beatParams, tapped: [...word].join('-') };
      remember('telegraphTap');
    }
    return say('back', { word, code: [...word].map(morse).join(' ') }, path);
  }

  // ---- Your own strip of tape: a column for each letter, its dots and dashes, the letter pencilled under them.
  let col = null;
  let fresh = true; // the last word has gone: the next mark starts a clean strip
  function mark(sym) {
    if (fresh) tape.replaceChildren();
    fresh = false;
    if (!col) {
      col = el('span', 'tg-ch');
      col.append(el('span', 'tg-code'), el('span', 'tg-letter'));
      tape.append(col);
    }
    col.firstChild.append(el('i', sym === '-' ? 'dash' : 'dot'));
  }
  function letter(ch) {
    if (col) col.lastChild.textContent = ch;
    col = null;
  }
  function print(word) {
    fresh = true;
    for (const ch of word) {
      for (const sym of morse(ch)) mark(sym);
      letter(ch);
    }
    fresh = true;
  }

  // ---- The key itself: pointer (mouse, pen, touch) or Space/Enter held on it.
  let downAt = 0;
  let pin = 0; // where the key was on screen when it was pressed
  let code = '';
  let word = '';
  let timer = 0;
  let hum = 0;
  function sendWord() {
    clearTimeout(timer);
    const w = word;
    word = '';
    fresh = true;
    if (w) answer(w);
  }
  function endLetter() {
    const ch = LETTERS[code] || '?';
    code = '';
    letter(ch);
    $('announcer').textContent = ch; // the tape is a picture; a screen reader hears each letter as it is read
    word += ch;
    if (word.length >= MAX) return sendWord();
    timer = setTimeout(sendWord, WORD_MS - LETTER_MS);
    return undefined;
  }
  // When the hand moved, not when the page got round to it: on a busy phone a handler can run late, and a dot timed
  // by the handler would read as a dash. (Falls back to now if a browser's event clock isn't the page's clock.)
  const when = (e) => {
    const now = performance.now();
    return e?.timeStamp > 0 && e.timeStamp <= now + 50 ? e.timeStamp : now;
  };
  function down(e) {
    if (downAt) return;
    downAt = when(e);
    pin = key.getBoundingClientRect().top;
    clearTimeout(timer);
    key.classList.add('is-down');
    if (!sound.on) return;
    sound.play('beep', 0.12);
    hum = setInterval(() => sound.play('beep', 0.12), 100);
  }
  function up(e) {
    if (!downAt) return;
    const sym = when(e) - downAt >= DASH_MS ? '-' : '.';
    downAt = 0;
    clearInterval(hum);
    key.classList.remove('is-down');
    if (code.length < 7) code += sym;
    mark(sym);
    timer = setTimeout(endLetter, LETTER_MS);
  }
  // Mid-word, a new line in the script (the signal, a note) scrolls the prompt book: the key stays under the hand.
  const book = document.querySelector('.book__page');
  book?.addEventListener('scroll', () => {
    const drift = key.getBoundingClientRect().top - pin;
    if ((downAt || code || word) && Math.abs(drift) > 1) book.scrollTop += drift;
  }, { passive: true });
  const isKey = (e) => e.key === ' ' || e.key === 'Enter';
  key.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    try {
      key.setPointerCapture(e.pointerId);
    } catch {
      // The pointer has already gone (or the browser can't capture it): the press still counts.
    }
    down(e);
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) key.addEventListener(type, up);
  key.addEventListener('contextmenu', (e) => e.preventDefault());
  key.addEventListener('keydown', (e) => {
    if (!isKey(e)) return;
    e.preventDefault();
    if (!e.repeat) down(e);
  });
  key.addEventListener('keyup', (e) => {
    if (!isKey(e)) return;
    e.preventDefault();
    up(e);
  });

  // ---- Or type the letters: the same word, printed on the tape in Morse, the same answer.
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const typed = input.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, MAX);
    if (!typed) return;
    clearTimeout(timer);
    code = '';
    word = '';
    col = null;
    print(typed);
    answer(typed);
  });
}
