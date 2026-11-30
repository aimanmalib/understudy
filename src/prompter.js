// Line!: after the show, prompt the understudy. It dries mid-line, having forgotten where the exit leads, and the
// visitor is in the prompt corner: type the address of the real way out. One letter off counts, kindly; a wrong
// answer gets a hint (never a dead end), and "Tell me" gives the line. Either way you learn the real address, and the
// understudy finishes the line in the script with it.

import routes from '../content/routes.json';
import { addBeats } from './beats.js';
import { editDistance } from './match.js';

addBeats({ prompterDry: ['prompter.dryDir', 'prompter.dryLine'], prompterLine: ['prompter.lineDir', 'prompter.lineSay'] });

const PATHS = routes.routes.map((r) => r.path).sort((a, b) => (a === '/') - (b === '/')); // Home last
/** An address as the visitor might type it: any case, with or without its slash; "/" alone is Home. */
const bare = (s) => {
  const v = String(s).trim().toLowerCase();
  return v === '/' ? 'home' : v.replace(/^\/+|\/+$/g, '');
};

export function wirePrompter({ t, $, i18n, state, best, pageName, remember }) {
  const box = $('play-prompter');
  if (!box) return;
  box.classList.add('tp');
  // An element; with a copy key, its text follows the language switch (the page re-applies every data-i18n).
  const make = (tag, className = '', key = '') => {
    const node = Object.assign(document.createElement(tag), { className });
    if (key) node.textContent = t((node.dataset.i18n = `prompter.${key}`));
    return node;
  };
  const want = bare(best);

  const start = make('button', 'btn', 'start');
  start.type = 'button';
  const line = make('p', 'pc-line');
  const blank = make('span', 'pc-blank');
  blank.textContent = `/${'_'.repeat(Math.max(4, want.length))}`;
  line.append(make('span', '', 'blank'), ' ', blank);
  const form = make('form', 'pc-form');
  line.hidden = form.hidden = true;
  const label = make('label', 'tp-label', 'label');
  label.htmlFor = 'pc-way';
  const input = Object.assign(make('input', 'tp-input'), { id: 'pc-way', autocomplete: 'off', spellcheck: false, enterKeyHint: 'go' });
  input.setAttribute('autocapitalize', 'none');
  const tell = make('button', 'btn btn--quiet', 'tell');
  tell.type = 'button';
  const row = make('div', 'tp-row');
  row.append(input, make('button', 'btn', 'go'));
  form.append(label, row, tell);
  const said = make('p', 'tp-said');
  said.setAttribute('role', 'status');
  box.append(make('h4', 'tp-h', 'title'), make('p', 'tp-p', 'intro'), start, line, form, said);

  let misses = 0;
  let last = null;
  // The address as the line has it, in whichever language is on ("/" is Home): read when the text is drawn.
  const named = (p) => (p === '/' ? `/ (${pageName(p)})` : p);
  const way = { toString: () => named(best) };
  function say(msgs, slots, done) {
    last = [msgs, slots, done];
    said.replaceChildren(msgs.map((m) => t(`prompter.${m}`, { way, ...slots })).join(' '));
    if (!done) return null;
    const exit = make('a', 'line__exit');
    exit.textContent = t('prompter.take', { page: pageName(best) });
    exit.href = best;
    said.append(' ', exit);
    return exit;
  }
  i18n.onChange(() => last && say(...last));

  start.addEventListener('click', () => {
    remember('prompterDry');
    line.hidden = false;
    form.hidden = false;
    input.focus();
    start.hidden = true;
  });

  // The understudy finishes the line, the script has it, and the way out is right there.
  function finish(msg, slots) {
    state.beatParams = { ...state.beatParams, promptWay: way };
    remember('prompterLine');
    blank.textContent = best;
    blank.classList.add('is-said');
    form.hidden = true;
    say([msg], slots, true).focus();
  }

  tell.addEventListener('click', () => finish('told'));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const typed = bare(input.value);
    if (typed === want) return finish('right');
    if (typed && editDistance(typed, want) === 1) return finish('close', { typed: `/${typed}` });
    misses += 1;
    const doors = new Intl.ListFormat(i18n.lang, { type: 'disjunction' }).format(PATHS.map(named));
    const other = typed && PATHS.find((p) => bare(p) === typed);
    const msgs = [other ? 'other' : 'wrong'];
    if (misses > 1) msgs.push(want === 'home' ? 'clueHome' : 'clue');
    say(msgs, { typed: other ? named(other) : `/${typed}`, doors, first: want[0], n: want.length });
    input.select();
    said.scrollIntoView({ block: 'nearest' });
    return undefined;
  });
}
