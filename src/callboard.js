// The call board: notes pinned by the last people who got lost here, and a way to leave one for the next. A note is
// two phrase ids (content/callboard.json), so it can't be unkind and it reads in the reader's own language: pinned in
// Malay, read in Hindi. Without the API (offline, or the board is down) the board still shows the notes the cast
// pinned before opening night, and says why it can't take a new one.
import phrases from '../content/callboard.json' with { type: 'json' };

// A note starts with a capital even when its template starts with the word ("{word} ahead." → "The cardboard ahead.").
const sayNote = (t, { t: tpl, w }) => {
  const text = t(`callboard.templates.${tpl}`, { word: t(`callboard.words.${w}`) });
  return text.charAt(0).toLocaleUpperCase() + text.slice(1);
};

/** List items for notes (newest first), padded with the cast's notes to three. Shared by the book and the home page. */
export function noteItems(notes, t) {
  const when = (at) => {
    if (!at) return t('callboard.seeded');
    const age = Date.now() - at;
    if (age < 5 * 60_000) return t('callboard.justNow');
    if (age < 6 * 3600_000) return t('callboard.earlier');
    return t('callboard.longAgo');
  };
  const shown = notes.length >= 3 ? notes : [...notes, ...phrases.seed.map(([tpl, w]) => ({ t: tpl, w, at: 0 }))].slice(0, 3);
  return shown.map((n) => {
    const li = document.createElement('li');
    li.className = 'callboard__note';
    const words = document.createElement('span');
    words.textContent = sayNote(t, n);
    const stamp = document.createElement('span');
    stamp.className = 'callboard__when';
    stamp.textContent = when(n.at);
    li.append(words, stamp);
    return li;
  });
}

/** The notes on the board now (newest first), or null when the board can't be reached. */
export async function fetchNotes() {
  // Offline, the board is backstage: don't ask (a failed request would leave an error in the browser's console).
  if (globalThis.navigator?.onLine === false) return null;
  try {
    const res = await fetch('/api/notes', { cache: 'no-store' });
    if (!res.ok) return null;
    return (await res.json()).notes || [];
  } catch {
    return null;
  }
}

/** The board in the prompt book, shown once the show is on. */
export function createCallboard({ i18n, $ }) {
  const t = i18n.t;
  let notes = [];
  let reachable = true;
  let started = false;
  let pinned = false;
  let status = ''; // the key of the last message under the board, so it follows a change of language
  // The note being written: start from a random phrase; the two buttons step through the phrases and the words.
  const draft = {
    t: phrases.templates[Math.floor(Math.random() * phrases.templates.length)],
    w: phrases.words[Math.floor(Math.random() * phrases.words.length)],
  };
  const step = (list, id) => list[(list.indexOf(id) + 1) % list.length];

  function render() {
    $('callboard-notes').replaceChildren(...noteItems(notes, t));
    $('cb-draft').textContent = sayNote(t, draft);
    $('cb-pin').disabled = !reachable || pinned;
    if (!reachable) status = 'callboard.backstage';
    $('callboard-status').textContent = status ? t(status) : '';
  }

  async function load() {
    const got = await fetchNotes();
    reachable = got !== null;
    if (got) notes = got;
    render();
  }

  async function pin(e) {
    e.preventDefault();
    if (pinned || !reachable) return;
    const note = { ...draft };
    $('cb-pin').disabled = true;
    try {
      const res = await fetch('/api/notes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(note) });
      const body = await res.json();
      if (body.notes) notes = body.notes;
      if (body.ok) pinned = true;
      status = body.ok ? 'callboard.pinned' : body.error === 'same' ? 'callboard.same' : 'callboard.slowDown';
    } catch {
      reachable = false;
    }
    render();
  }

  return {
    show() {
      $('callboard').hidden = false;
      if (started) return;
      started = true;
      $('callboard-form').addEventListener('submit', pin);
      $('cb-template').addEventListener('click', () => {
        draft.t = step(phrases.templates, draft.t);
        render();
      });
      $('cb-word').addEventListener('click', () => {
        draft.w = step(phrases.words, draft.w);
        render();
      });
      render();
      load();
    },
    render() {
      if (started) render();
    },
    /** The newest note in the reader's language (the cast's own until visitors pin some), for the show. */
    newestText() {
      const [tpl, w] = phrases.seed[0];
      return sayNote(t, notes[0] || { t: tpl, w });
    },
  };
}
