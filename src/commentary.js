// The director's commentary: a switch in the strip tapes numbered cue labels to the stage, glow tape the way a dark
// stage marks its spots, one by each part that does something, with a sentence on how it works. The stage is a picture
// hidden from screen readers, so the same sentences are a real list under it; on a small stage the tape keeps only its
// numbers and that list is what you read. Remembered like Pause motion. Off leaves nothing behind.
// Each label's place is a class in src/styles/parts/commentary.css; its words follow the language switch (data-i18n).

const CUES = ['strip', 'costume', 'ghost', 'moon', 'lights', 'house'];

export function wireCommentary({ t, memory, stage, $ }) {
  const button = $('commentary');
  if (!button) return;
  let shown = [];

  // An element; with a copy key, its words now and after every change of language.
  const el = (tag, className, key) => {
    const node = Object.assign(document.createElement(tag), { className });
    if (key) node.textContent = t((node.dataset.i18n = key));
    return node;
  };

  function set(on) {
    for (const node of shown) node.remove();
    shown = [];
    button.setAttribute('aria-pressed', String(on));
    if (!on) return;
    const tape = el('ol', 'dc');
    const list = el('ol', 'dc-list');
    list.id = 'dc-list';
    list.setAttribute('aria-label', t((list.dataset.i18nLabel = 'commentary.title')));
    CUES.forEach((cue, i) => {
      const label = el('li', `dc__cue dc__cue--${cue}`);
      label.append(Object.assign(el('b', 'dc__n'), { textContent: String(i + 1) }), el('span', 'dc__text', `commentary.${cue}`));
      tape.append(label);
      list.append(el('li', '', `commentary.${cue}`));
    });
    stage.append(tape); // inside the stage, which screen readers skip: the list after it says the same
    stage.after(list);
    shown = [tape, list];
  }

  button.addEventListener('click', () => {
    const on = !shown.length;
    set(on);
    memory.set('commentary', on);
  });
  if (memory.load().commentary) set(true);
}
