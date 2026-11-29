import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { readJson } from './load.js';
import { createCallboard } from '../../api/callboard.mjs';

const phrases = readJson('content/callboard.json');
const langs = ['en', 'ms', 'hi'].map((l) => readJson(`content/i18n/${l}.json`).callboard);

test('call board: every phrase has words in every language, and every template has a slot for the word', () => {
  for (const c of langs) {
    for (const id of phrases.templates) assert.match(c.templates[id], /\{word\}/, id);
    for (const id of phrases.words) assert.ok(c.words[id], id);
  }
  for (const [t, w] of phrases.seed) assert.ok(phrases.templates.includes(t) && phrases.words.includes(w));
});

test('call board: only known phrases can be pinned, newest first', () => {
  let clock = 1_000_000;
  const board = createCallboard({ phrases, now: () => clock, gapMs: 0 });
  assert.equal(board.pin({ t: 'try', w: 'exit' }).ok, true);
  for (const bad of [{ t: 'try', w: '<script>' }, { t: 'say', w: 'exit' }, {}, null, { t: 'toString', w: 'constructor' }]) {
    assert.deepEqual(board.pin(bad), { ok: false, error: 'invalid' });
  }
  clock += 1;
  assert.equal(board.pin({ t: 'praise', w: 'teapot' }).ok, true);
  assert.deepEqual(board.list().map((n) => `${n.t}/${n.w}`), ['praise/teapot', 'try/exit']);
});

test('call board: one note per visitor every 20 seconds, no exact repeats, a busy minute is capped', () => {
  let clock = 0;
  const board = createCallboard({ phrases, now: () => clock, perMinute: 3 });
  assert.equal(board.pin({ t: 'try', w: 'exit' }, 'a').ok, true);
  assert.equal(board.pin({ t: 'try', w: 'home' }, 'a').error, 'slow-down');
  clock = 21_000;
  assert.equal(board.pin({ t: 'try', w: 'exit' }, 'b').error, 'same');
  assert.equal(board.pin({ t: 'try', w: 'home' }, 'b').ok, true);
  assert.equal(board.pin({ t: 'kind', w: 'lead' }, 'c').ok, true);
  assert.equal(board.pin({ t: 'was', w: 'lead' }, 'd').error, 'busy');
});

test('call board: keeps its notes in a file, and drops anything in it that is not a known phrase', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'callboard-'));
  try {
    const file = path.join(dir, 'notes.json');
    const a = createCallboard({ phrases, file, gapMs: 0 });
    a.pin({ t: 'thanks', w: 'understudy' });
    const saved = JSON.parse(readFileSync(file, 'utf8'));
    saved.push({ t: 'try', w: 'free text', at: 1 });
    writeFileSync(file, JSON.stringify(saved));
    const b = createCallboard({ phrases, file, gapMs: 0 });
    assert.deepEqual(b.list().map((n) => `${n.t}/${n.w}`), ['thanks/understudy']);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
