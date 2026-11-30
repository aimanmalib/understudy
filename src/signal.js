// After the show the ghost light sends its one word in Morse: the way out. The light flickers the dots and dashes,
// a strip of tape on the stage prints them as they go, and each letter comes up when it is complete. With sound on,
// it beeps like a radio operator's key. Under reduced motion the tape is printed at once and the light stays steady.
// Decoration only (the stage is hidden from screen readers): the script says the same thing in words.

import { $, prefersReducedMotion } from './stage-kit.js';
import { signalWord, morse, timeline } from './morse.js';

export const UNIT_MS = 200; // a dot: at most 2.5 flashes a second, under the three-flash limit
const REPEAT_MS = 2600; // the pause before the word goes out again

export function createSignal({ stage, best, sound }) {
  const word = signalWord(best);
  const steps = timeline(word);
  const tape = $('morse');
  const light = $('ghostlight');
  const marks = [];
  const letters = [];
  let timer = 0;
  let started = false;

  function print() {
    tape.replaceChildren(...[...word].map((ch) => {
      const col = document.createElement('span');
      col.className = 'morse__ch';
      const code = document.createElement('span');
      code.className = 'morse__code';
      for (const sym of morse(ch)) {
        const mark = document.createElement('i');
        mark.className = sym === '-' ? 'dash' : 'dot';
        marks.push(mark);
        code.append(mark);
      }
      const letter = document.createElement('span');
      letter.className = 'morse__letter';
      letter.textContent = ch;
      letters.push(letter);
      col.append(code, letter);
      return col;
    }));
    tape.hidden = false;
  }

  const dark = () => stage.classList.contains('is-dark');

  function send(i) {
    if (i >= steps.length) {
      timer = setTimeout(() => send(0), REPEAT_MS);
      return;
    }
    const s = steps[i];
    light.classList.remove('is-signal-off');
    marks[i].classList.add('on');
    letters.forEach((el, k) => el.classList.toggle('now', k === s.letter));
    if (!dark()) sound.play('beep', (s.on * UNIT_MS) / 1000);
    timer = setTimeout(() => {
      light.classList.add('is-signal-off');
      if (s.last) letters[s.letter].classList.add('on');
      timer = setTimeout(() => send(i + 1), s.off * UNIT_MS);
    }, s.on * UNIT_MS);
  }

  return {
    get started() { return started; },
    start() {
      if (started || !steps.length) return;
      started = true;
      print();
      if (prefersReducedMotion()) {
        for (const el of [...marks, ...letters]) el.classList.add('on');
        return;
      }
      stage.classList.add('is-signalling');
      light.classList.add('is-signal-off');
      timer = setTimeout(() => send(0), UNIT_MS * 3);
    },
    stop() {
      clearTimeout(timer);
      light.classList.remove('is-signal-off');
      stage.classList.remove('is-signalling');
    },
  };
}
