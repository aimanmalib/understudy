// The ghost light's signal, as data. The station signed off in Morse code on the night of the last transmission; the
// ghost light still sends one word: the way out, spelled as its address ("/" is HOME).

const CODE = {
  a: '.-', b: '-...', c: '-.-.', d: '-..', e: '.', f: '..-.', g: '--.', h: '....', i: '..', j: '.---', k: '-.-', l: '.-..', m: '--',
  n: '-.', o: '---', p: '.--.', q: '--.-', r: '.-.', s: '...', t: '-', u: '..-', v: '...-', w: '.--', x: '-..-', y: '-.--', z: '--..',
};

/** The word the ghost light sends for a page: its address in capitals, letters only. */
export const signalWord = (path) => (path === '/' ? 'home' : String(path).replace(/^\//, '')).replace(/[^a-z]/gi, '').toUpperCase();

/** Dots and dashes for one letter ('' when it has none). */
export const morse = (letter) => CODE[String(letter).toLowerCase()] ?? '';

/**
 * The light's timing, in units: a dot is on for 1, a dash for 3; the light is off for 1 inside a letter, 3 between
 * letters and 7 after the word. One entry per dot or dash: { on, off, letter (its index), last (ends the letter) }.
 */
export function timeline(word) {
  const out = [];
  const letters = [...String(word)].filter((ch) => morse(ch));
  letters.forEach((ch, i) => {
    const code = morse(ch);
    [...code].forEach((sym, j) => {
      const last = j === code.length - 1;
      out.push({ on: sym === '-' ? 3 : 1, off: last ? (i === letters.length - 1 ? 7 : 3) : 1, letter: i, last });
    });
  });
  return out;
}
