import { test } from 'node:test';
import assert from 'node:assert/strict';
import { diagnose, prepare } from '../../src/diagnose.js';
import { editDistance, describeEdit, alsoClose } from '../../src/match.js';
import { closePages } from '../../src/pages.js';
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

test('a typo that could be more than one page offers the others that are just as close', () => {
  const also = (p) => { const v = diagnose(p, ctx); return [v.best, v.also]; };
  assert.deepEqual(also('/shoe'), ['/shows', ['/tickets']]); // one letter from "show" and from "shop"
  assert.deepEqual(also('/teams'), ['/cast', ['/notes']]); // "team" and "terms"
  assert.deepEqual(also('/team-blog'), ['/cast', ['/notes']]); // two words, two pages
  assert.deepEqual(also('/tickts'), ['/tickets', []]);
  assert.deepEqual(also('/seach'), ['/search', []]); // "seats" is two letters off: not as close as "search"
  assert.deepEqual(also('/cost'), ['/tickets', []]); // a word for the price, not a typo of "cast"
  for (const c of cases) {
    const v = diagnose(c.path, ctx);
    assert.ok(v.also.length <= 2 && !v.also.includes(v.best) && !v.also.includes('/'), c.path);
  }
  assert.deepEqual(alsoClose('zzzz', ctx.candidates, null), []);
});

test('search finds the page behind a typo when nothing matches exactly', () => {
  const data = contentData();
  const close = (q) => closePages(q, data.routes, data.synonyms, ctx.candidates);
  assert.deepEqual(close('tickts'), ['/tickets']); // the strip's Search link from /tickts
  assert.deepEqual(close('notes old post'), ['/notes']); // from /notes/2019/old-post
  assert.deepEqual(close('teams'), ['/cast', '/notes']);
  assert.deepEqual(close('the lost libretto'), []); // short words are not read as typos: "lost" is near three pages
  assert.deepEqual(close('asdfgh'), []);
});

test('a typo in one word of a longer address still finds the page', () => {
  const read = (p) => { const v = diagnose(p, ctx); return [v.kind, v.best, v.info.target]; };
  assert.deepEqual(read('/cheap-tikets'), ['typoWord', '/tickets', 'tickets']);
  assert.deepEqual(read('/our-pricng'), ['typoWord', '/tickets', 'pricing']);
  assert.deepEqual(read('/old-blgo'), ['typoWord', '/notes', 'blog']); // four letters: only a swap counts
  assert.deepEqual(read('/the-lost-libretto'), ['unknown', null, undefined]); // "lost" is not a typo of cast, cost or post
  for (const w of readJson('content/site.json').getLostWords) assert.notEqual(diagnose(`/${w}`, ctx).kind, 'typoWord', w);
});
