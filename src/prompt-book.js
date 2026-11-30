// The prompt book: the show as a script, in text. It is built from the state of the show every time (model), drawn as
// a list (renderScript), revealed line by line (revealAll), announced to screen readers, and, with sound on, spoken.
// Side by side with the stage it scrolls on its own, and a cue at its foot says what is further down.

import { costumeLine } from './costume/index.js';
import { $, wide, prefersReducedMotion, LINE_GAP_MS } from './stage-kit.js';
import { signalWord } from './morse.js';
import { extraBeats } from './beats.js';

export function createPromptBook({ i18n, state, costume, visit, offline, best, pageName, whyText, sound, noteText }) {
  const t = i18n.t;

  function model() {
    const who = t('script.who');
    const lines = [['act', t('script.act')], ['dir', t('script.dark')]];
    if (offline) lines.push(['dir', t('script.offline')]);
    if (visit === 1) {
      for (let k = 1; k <= state.knocks; k += 1) lines.push(['dir', t(`script.knock${k}`)]);
    } else {
      const v = Math.min(visit, 5);
      lines.push(['dir', t(`script.visit${v}Dir`)], ['say', t('script.who'), t(`script.visit${v}Say`, { n: visit })]);
    }
    if (!state.open) return lines;
    if (costume.blocked) {
      lines.push(['dir', t('script.blocked')]);
    } else {
      lines.push(['dir', t('script.enter', { costume: t(`costumes.${costume.type}`) })]);
      if (costume.secret) lines.push(['dir', t('script.secret')]);
      lines.push(['say', who, costumeLine(costume, i18n.lines, visit), 'costume']);
    }
    lines.push(['whisper', who, t('script.whisper'), whyText()]);
    lines.push(['exit', t('script.exit', { page: pageName(best) }), best, t('script.points')]);
    // Every beat after the show: [event, stage direction, the understudy's line or nothing].
    const beats = {
      pulled: ['script.pulled', 'script.pulledLine'],
      restored: ['script.restored', null],
      lights: ['script.lightsOut', 'script.lightsLine'],
      house: ['script.houseUp', 'script.houseLine'],
      returned: ['script.returnedDir', 'script.returnedLine'],
      boo: ['script.booDir', 'script.booLine'],
      moon: ['script.moonDir', 'script.moonLine'],
      idle: ['script.idleDir', 'script.idleLine'],
      signal: ['script.signalDir', 'script.signalLine'],
      note: ['script.noteDir', 'script.noteLine'],
      sos: ['script.sosDir', null],
      poked: ['script.pokedDir', 'script.pokedLine'],
      powerCut: ['script.powerCut', null],
      powerBack: ['script.powerBack', null],
      ...extraBeats,
    };
    const code = [...signalWord(best)].join('-');
    const note = state.events.includes('note') && noteText ? noteText() : '';
    for (const e of state.events) {
      const [dir, say] = beats[e] || [];
      const slots = { code, note, ...(state.beatParams || {}) };
      if (dir) lines.push(['dir', t(dir, slots)]);
      if (say) lines.push(['say', who, t(say, slots)]);
    }
    return lines;
  }

  function lineNode([kind, a, b, c]) {
    const li = document.createElement('li');
    li.className = `line line--${kind}${kind === 'say' && c === 'costume' ? ' line--costume' : ''}`;
    if (kind === 'say' || kind === 'whisper') {
      const name = document.createElement('span');
      name.className = 'line__who';
      name.textContent = a;
      li.append(name, ' ');
      if (kind === 'whisper') {
        const how = document.createElement('span');
        how.className = 'line__how';
        how.textContent = b;
        li.append(how, ' ');
      }
      const words = document.createElement('span');
      words.className = 'line__words';
      words.textContent = kind === 'whisper' ? c : b;
      li.append(words);
    } else if (kind === 'exit') {
      const how = document.createElement('span');
      how.className = 'line__how line__how--block';
      how.textContent = c;
      li.append(how);
      const link = document.createElement('a');
      link.href = b;
      link.className = 'line__exit';
      link.textContent = a;
      li.append(link);
    } else {
      li.textContent = a;
    }
    return li;
  }

  function lineText([kind, a, b, c]) {
    if (kind === 'whisper') return `${a}, ${b}: ${c}`;
    if (kind === 'exit') return `${c} ${a}`;
    if (kind === 'say') return `${a}: ${b}`;
    return a;
  }

  function bookCue() {
    const page = document.querySelector('.book__page');
    const more = $('book-more');
    if (!page || !more) return;
    const below = page.scrollHeight - page.scrollTop - page.clientHeight > 40;
    // It names the lighting desk: once the desk is in view, the cue has nothing left to say.
    const desk = $('desk');
    const deskInView = desk && !desk.hidden && desk.offsetTop - page.scrollTop < page.clientHeight - 60;
    more.hidden = !(state.open && wide() && below && !deskInView);
  }

  function renderScript({ announce = true } = {}) {
    const lines = model();
    const list = $('script');
    const shown = Math.min(state.revealed, lines.length);
    const before = list.children.length;
    list.replaceChildren(...lines.slice(0, shown).map(lineNode));
    // Surtitles show what the understudy says; the plain explanation is already in the strip above the stage.
    const spoken = lines.slice(0, shown).filter(([kind]) => kind === 'say').pop();
    $('surtitle').textContent = spoken ? spoken[2] : '';
    if (!announce || shown <= before) return;
    const fresh = lines.slice(before, shown);
    for (let i = before; i < shown; i += 1) list.children[i].classList.add('line--new');
    $('announcer').textContent = fresh.map(lineText).join(' ');
    setTimeout(bookCue, 700);
    // On air: with sound on, the understudy's lines go out in a voice (queued, one after another).
    for (const [kind, , b, c] of fresh) {
      if (kind === 'say') sound.say(b, i18n.lang);
      if (kind === 'whisper') sound.say(c, i18n.lang);
    }
    // Side by side, the prompt book scrolls on its own: follow the newest line, but never past the line that
    // matters. During the show that is the costume's line (the joke); after it, the first line of each new beat.
    const book = list.closest('.book__page');
    if (!book || !wide()) return;
    const top = (el) => el.getBoundingClientRect().top - book.getBoundingClientRect().top + book.scrollTop;
    const newest = list.children[shown - 1];
    const first = top(list.children[0]);
    // Whole ruled lines only (every line of the script is 28px), so nothing is cut in half at the top; rounded up,
    // so the newest line clears the "more below" cue at the foot once the show is on.
    const snap = (y) => (y > first ? first + Math.ceil((y - first) / 28) * 28 : y > first / 2 ? first : 0);
    let target = snap(top(newest) + newest.offsetHeight + (state.open ? 64 : 16) - book.clientHeight);
    const anchor = state.events.length ? list.children[before] : list.querySelector('.line--costume');
    if (anchor) target = Math.min(target, top(anchor));
    book.scrollTo({ top: Math.max(0, target), behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  }

  function revealAll(step = LINE_GAP_MS) {
    const total = model().length;
    if (prefersReducedMotion() || step === 0) {
      state.revealed = total;
      renderScript();
      return;
    }
    const tick = () => {
      if (state.revealed >= model().length) return;
      state.revealed += 1;
      renderScript();
      setTimeout(tick, step);
    };
    tick();
  }

  return { model, renderScript, revealAll, bookCue };
}
