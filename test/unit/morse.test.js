import { test } from 'node:test';
import assert from 'node:assert/strict';
import { signalWord, morse, timeline } from '../../src/morse.js';
import { prepare } from '../../src/diagnose.js';
import { contentData } from './load.js';

test('the ghost light sends the way out as its address, and HOME for the home page', () => {
  assert.equal(signalWord('/tickets'), 'TICKETS');
  assert.equal(signalWord('/'), 'HOME');
  for (const r of prepare(contentData()).routes) {
    const word = signalWord(r.path);
    assert.match(word, /^[A-Z]+$/, r.path);
    for (const ch of word) assert.ok(morse(ch), `${r.path}: no Morse for ${ch}`);
  }
});

test('Morse timing: dot 1, dash 3, gaps of 1 inside a letter, 3 between letters, 7 after the word', () => {
  assert.equal(morse('s'), '...');
  assert.equal(morse('K'), '-.-');
  assert.deepEqual(timeline('E'), [{ on: 1, off: 7, letter: 0, last: true }]);
  assert.deepEqual(timeline('TE'), [{ on: 3, off: 3, letter: 0, last: true }, { on: 1, off: 7, letter: 1, last: true }]);
  const units = timeline('TICKETS').reduce((n, s) => n + s.on + s.off, 0);
  assert.equal(units, 60); // 53 for the word, 7 after it
  assert.equal(timeline('TICKETS').filter((s) => s.last).length, 7);
});
