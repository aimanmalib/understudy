// The keys: "?" (or the button in the footer) opens a list of every key the 404 answers to, and four letters press
// the page's own buttons: K knocks, G takes the way out, P pauses motion, C turns the director's commentary on. One-key
// shortcuts get in the way of speech input and of anyone who types by accident, so the list has a switch that turns
// them off, remembered (WCAG 2.1.4). Letters never fire in a text box, while an input method composes a character,
// with a modifier held, or on a key held down; a fader or a check box takes arrows and Space, so letters still work
// there. Escape belongs to the list while it is open, not to the show. K knocks only before the show, and the list
// says so once the curtain is up.

// [the key, what it does (copy key)]. The keys' names are the ones printed on keyboards, in every language.
const ROWS = [
  ['?', 'keys.list'],
  ['K', 'keys.knock'],
  ['G', 'keys.go'],
  ['P', 'keys.motion'],
  ['C', 'keys.commentary'],
  ['Esc', 'keys.escape'],
  ['Tab', 'keys.tab'],
  ['← ↑ → ↓', 'keys.arrows'],
  ['Space', 'keys.space'],
];

// Inputs that take no typed text: letters pressed on them are the page's, not the field's.
const NO_TEXT = new Set(['range', 'checkbox', 'radio', 'button', 'submit', 'reset', 'color', 'file', 'image']);
export const typing = (el) => {
  if (el?.closest?.('textarea, select, [contenteditable]:not([contenteditable="false"]), [role="application"]')) return true;
  const input = el?.closest?.('input');
  return Boolean(input && !NO_TEXT.has(input.type));
};
const usable = (el) => Boolean(el && !el.hidden && el.getClientRects().length);

export function wireKeys({ t, memory, state, $ }) {
  const off = () => memory.load().keysOff === true;
  const wayOut = () => (usable($('exit-best')) ? $('exit-best') : document.querySelector('#exits .exit--home'));
  const LETTERS = { k: () => (state.open ? null : $('knock')), g: wayOut, p: () => $('motion'), c: () => $('commentary') };

  // An element; with a copy key, its words now and after every change of language (data-i18n, src/i18n.js).
  const el = (tag, props = {}, key) => {
    const node = Object.assign(document.createElement(tag), props);
    if (key) node.textContent = t((node.dataset.i18n = key));
    return node;
  };
  const kbd = (cap) => el('kbd', { className: 'keys__kbd', textContent: cap });

  const dialog = el('dialog', { className: 'keys', id: 'keys' });
  dialog.setAttribute('aria-labelledby', 'keys-title');
  const card = el('div', { className: 'keys__card' });
  const list = el('dl', { className: 'keys__list' });
  let knockLine = null;
  for (const [cap, key] of ROWS) {
    const dt = el('dt');
    cap.split(' ').forEach((part, i) => dt.append(...(i ? [' ', kbd(part)] : [kbd(part)])));
    const row = el('div', { className: 'keys__row' });
    const dd = el('dd', {}, key);
    if (key === 'keys.knock') knockLine = dd;
    row.append(dt, dd);
    list.append(row);
  }
  // After the curtain is up, K has nothing left to knock: the line says the show is on, in the language of the moment.
  const sayKnock = () => { knockLine.textContent = t((knockLine.dataset.i18n = state.open ? 'keys.knockDone' : 'keys.knock')); };
  $('stage')?.addEventListener('show:open', sayKnock);
  const box = el('input', { type: 'checkbox', id: 'keys-letters', className: 'keys__box' });
  const toggle = el('label', { className: 'keys__toggle' });
  toggle.append(box, el('span', {}, 'keys.letters'));
  // Close first, by the title: it takes the focus when the list opens, and a phone opens the list at its top.
  const close = el('button', { type: 'button', className: 'btn keys__close', autofocus: true }, 'keys.close');
  const head = el('div', { className: 'keys__head' });
  head.append(el('h2', { className: 'keys__title', id: 'keys-title' }, 'keys.title'), close);
  card.append(head, el('p', { className: 'keys__intro' }, 'keys.intro'), list, el('p', { className: 'keys__secret' }, 'keys.secret'), toggle);
  dialog.append(card);
  document.body.append(dialog);

  const opener = el('button', { type: 'button', className: 'linkish', id: 'keys-open' });
  opener.append(el('span', {}, 'keys.open'), ' ', kbd('?'));
  const foot = el('p', { className: 'foot__keys' });
  foot.append(opener);
  document.querySelector('.foot__inner')?.append(foot);

  // Screen readers can announce a shortcut with its button; only while the letters are on (Escape always is).
  function mark() {
    const on = !off();
    box.checked = on;
    const set = (target, cap) => target && (on ? target.setAttribute('aria-keyshortcuts', cap) : target.removeAttribute('aria-keyshortcuts'));
    for (const [letter, find] of Object.entries(LETTERS)) set(letter === 'k' ? $('knock') : find(), letter.toUpperCase());
    set(opener, '?');
    $('pull')?.setAttribute('aria-keyshortcuts', 'Escape');
  }

  // Focus goes back where it came from: the button that opened the list (Safari doesn't focus a clicked button, so
  // it is named), or, from a key, whatever had it. Never left on a control inside the closed list.
  let before = null;
  const open = (from = document.activeElement) => {
    if (dialog.open) return;
    before = from;
    sayKnock();
    dialog.showModal();
  };
  opener.addEventListener('click', () => open(opener));
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); }); // the dimmed house around the card
  dialog.addEventListener('close', () => {
    if (before && before !== document.body && before.isConnected) before.focus();
    else if (dialog.contains(document.activeElement)) document.activeElement.blur();
  });
  // Escape closes the list (the browser does that); it must not also reach the stage, where it pulls the costume off.
  dialog.addEventListener('keydown', (e) => { if (e.key === 'Escape' && dialog.open) e.stopPropagation(); });
  box.addEventListener('change', () => {
    memory.set('keysOff', !box.checked);
    mark();
  });
  document.addEventListener('memory:forgotten', mark); // "Forget me" forgets this choice too: the letters are back on

  document.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.repeat || e.isComposing || e.keyCode === 229) return;
    if (dialog.open || off() || typing(e.target) || e.key.length !== 1) return;
    const key = e.key.toLowerCase();
    if (key === '?') {
      e.preventDefault();
      open();
      return;
    }
    const target = LETTERS[key]?.();
    if (!usable(target)) return;
    e.preventDefault();
    target.click();
  });
  queueMicrotask(mark); // after the strip has shown its way out (stage.js renders it right after the tools)
}
