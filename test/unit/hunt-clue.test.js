// The clue in "Find the understudy" (src/hunt-clue.js): what is chalked beside the hiding place, read off the same
// diagnosis the stage shows. Only letters of the site's own page names, never what was typed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { diagnose, prepare } from '../../src/diagnose.js';
import { lostPiece } from '../../src/hunt-clue.js';
import { contentData } from './load.js';

const ctx = prepare(contentData());
const clue = (path) => lostPiece(diagnose(path, ctx));

test('a missing or wrong letter is the letter the address lost', () => {
  assert.deepEqual(clue('/tickts'), { piece: 'e', why: 'lost', path: '/tickets' });
  assert.equal(clue('/tickats').piece, 'e');
});

test('two swapped letters are chalked the right way round', () => {
  assert.deepEqual(clue('/tikcets'), { piece: 'ck', why: 'swapped', path: '/tickets' });
});

test('with no lost letter, the nearest real page starts it, or "/" for the home page', () => {
  assert.deepEqual(clue('/tickets.php'), { piece: 't', why: 'page', path: '/tickets' });
  assert.deepEqual(clue('/hello'), { piece: '/', why: 'page', path: '/' });
  assert.deepEqual(lostPiece(undefined), { piece: '/', why: 'page', path: '/' });
});

test('nothing typed is ever chalked: an extra letter falls back to the page', () => {
  const { piece } = clue('/tickeets');
  assert.ok(['t', '/'].includes(piece), piece);
});
