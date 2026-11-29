import { test } from 'node:test';
import assert from 'node:assert/strict';
import { diagnose, prepare } from '../../src/diagnose.js';
import { editDistance, describeEdit, nearest } from '../../src/match.js';
import { contentData, readJson } from './load.js';

const ctx = prepare(contentData());
const { cases } = readJson('test/unit/fixtures/urls.json');

test('fixture has at least 60 labelled addresses', () => {
  assert.ok(cases.length >= 60, `only ${cases.length}`);
});

test('every labelled address gets the expected kind and best exit', () => {
  const wrong = [];
  for (const c of cases) {
    const v = diagnose(c.path, ctx);
    if (v.kind !== c.kind || v.best !== c.best || (c.edit && v.info.edit !== c.edit)) {
      wrong.push(`${c.path}: got ${v.kind}/${v.best}/${v.info.edit ?? ''}, want ${c.kind}/${c.best}/${c.edit ?? ''}`);
    }
  }
  const accuracy = 1 - wrong.length / cases.length;
  assert.ok(accuracy >= 0.9, `accuracy ${(accuracy * 100).toFixed(1)}%:\n${wrong.join('\n')}`);
  assert.deepEqual(wrong, [], wrong.join('\n'));
});

test('exits always end with home and search, best first, no duplicates', () => {
  for (const c of cases) {
    const { exits, best } = diagnose(c.path, ctx);
    assert.equal(new Set(exits).size, exits.length, c.path);
    assert.ok(exits.includes('/') && exits.includes('/search'), c.path);
    if (best) assert.equal(exits[0], best, c.path);
  }
});

test('every synonym and typo candidate points at a real page', () => {
  const real = new Set(ctx.routes.map((r) => r.path));
  for (const [word, path] of ctx.synonymOf) assert.ok(real.has(path), `${word} → ${path}`);
  for (const c of ctx.candidates) assert.ok(real.has(c.path), `${c.word} → ${c.path}`);
});

test('blocked words are flagged, ordinary words are not', () => {
  assert.equal(diagnose('/fuck-this', ctx).blocked, true);
  assert.equal(diagnose('/f4ck', ctx).blocked, false);
  assert.equal(diagnose('/sh1t', ctx).blocked, true);
  assert.equal(diagnose('/scunthorpe', ctx).blocked, false);
  assert.equal(diagnose('/pricing', ctx).blocked, false);
});

test('edit distance counts a swap of neighbours as one edit', () => {
  assert.equal(editDistance('tickets', 'tikcets'), 1);
  assert.equal(editDistance('tickets', 'tickts'), 1);
  assert.equal(editDistance('', 'abc'), 3);
  assert.equal(editDistance('same', 'same'), 0);
});

test('describeEdit names the single change', () => {
  assert.deepEqual(describeEdit('tickts', 'tickets'), { kind: 'missing', char: 'e' });
  assert.deepEqual(describeEdit('tickeets', 'tickets'), { kind: 'extra', char: 'e' });
  assert.deepEqual(describeEdit('tikcets', 'tickets'), { kind: 'transpose', chars: 'ck' });
  assert.deepEqual(describeEdit('tockets', 'tickets'), { kind: 'wrong', char: 'o', want: 'i' });
  assert.deepEqual(describeEdit('tix', 'tickets'), { kind: 'near' });
});

test('malformed and hostile input never throws', () => {
  const nasty = ['/%', '/%zz', '/%E0%A4%A', `/${'a/'.repeat(500)}`, '/\u0000', '/"><img src=x onerror=alert(1)>', '/javascript:alert(1)', '', null, undefined];
  for (const p of nasty) assert.doesNotThrow(() => diagnose(p, ctx), String(p));
});
