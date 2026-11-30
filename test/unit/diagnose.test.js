import { test } from 'node:test';
import assert from 'node:assert/strict';
import { diagnose, prepare } from '../../src/diagnose.js';
import { editDistance, describeEdit, alsoClose, within, closeness } from '../../src/match.js';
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
  const also = (p) => { const v = diagnose(p, ctx); return [v.best, v.also.map((o) => o.path)]; };
  assert.deepEqual(also('/shoe'), ['/shows', ['/tickets']]); // one letter from "show" and from "shop"
  assert.deepEqual(also('/teams'), ['/cast', ['/notes']]); // "team" and "terms"
  assert.deepEqual(also('/team-blog'), ['/cast', ['/notes']]); // two words, two pages
  assert.deepEqual(also('/tickts'), ['/tickets', []]);
  assert.deepEqual(also('/seach'), ['/search', []]); // "seats" is two letters off: not as close as "search"
  assert.deepEqual(also('/cost'), ['/tickets', []]); // a word for the price, not a typo of "cast"
  for (const c of cases) {
    const v = diagnose(c.path, ctx);
    const paths = v.also.map((o) => o.path);
    assert.ok(paths.length <= 2 && !paths.includes(v.best) && !paths.includes('/'), c.path);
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

test('on a tie, a page\'s own name beats another page\'s other name: /cst is the cast, "cost" only also close', () => {
  assert.equal(within('cst', ctx.candidates)[0].path, '/cast');
  const v = diagnose('/cst', ctx);
  assert.equal(v.kind, 'typo');
  assert.equal(v.best, '/cast');
  assert.deepEqual(v.also, [{ path: '/tickets', word: 'cost', reason: 'letter' }]);
});

test('every "Also close" page comes with the word it is close to and a reason in plain words', () => {
  const read = (p) => diagnose(p, ctx).also;
  assert.deepEqual(read('/shoe'), [{ path: '/tickets', word: 'shop', reason: 'letter' }]);
  assert.deepEqual(read('/teams'), [{ path: '/notes', word: 'terms', reason: 'letter' }]);
  assert.deepEqual(read('/team-blog'), [{ path: '/notes', word: 'blog', reason: 'alias' }]); // another name for the notes
  assert.deepEqual(read('/team-blgo'), [{ path: '/notes', word: 'blog', reason: 'swap' }]); // a second word, misspelt
  assert.deepEqual(read('/tickets/cast-list'), [{ path: '/cast', word: 'cast', reason: 'named' }]); // a page's own name
  assert.deepEqual(read('/crew-shop-help').map((o) => o.path), ['/tickets', '/notes']); // at most two besides the best
  assert.deepEqual(read('/cost'), []); // a word for the price, exactly: no second guesses
  assert.deepEqual(read('/notes/2019/old-post'), []); // "post" is the notes again, not another page
  assert.equal(closeness('tikcets', 'tickets'), 'swap');
  assert.equal(closeness('tickts', 'tickets'), 'letter');
  assert.equal(closeness('tckts', 'tickets'), 'two');
  const reasons = Object.keys(readJson('content/i18n/en.json').curtainExit.why);
  const probes = [...cases.map((c) => c.path), '/shoe', '/teams', '/team-blog', '/team-blgo', '/cst', '/tickets/cast-list', '/crew-shop-help', '/shop-tikets'];
  for (const p of probes) {
    const v = diagnose(p, ctx);
    for (const o of v.also) {
      assert.ok(reasons.includes(o.reason), `${p}: ${o.reason}`);
      assert.ok(o.word && o.path !== v.best && o.path !== '/', p);
      // Never further off than the best match: a typo's others are the same number of edits away.
      if (v.kind === 'typo') assert.ok(editDistance(v.info.seg.toLowerCase(), o.word) <= editDistance(v.info.seg.toLowerCase(), v.info.target), p);
    }
  }
});

test("the site's own Malay and Hindi names for its pages lead to those pages, and say which language they are", () => {
  // What the menus say in BM and हिंदी ("Cari", "टिकट", "Pelakon & krew"), typed as an address with dashes for spaces.
  const slug = (name) => name.normalize('NFC').toLowerCase().replace(/[\s&]+/g, '-').replace(/-+/g, '-');
  for (const lang of ['ms', 'hi']) {
    const { pages } = readJson(`content/i18n/${lang}.json`);
    for (const [path, name] of Object.entries(pages)) {
      const v = diagnose(`/${encodeURIComponent(slug(name))}`, ctx);
      assert.equal(v.best, path, `${lang} “${name}” → ${v.kind}/${v.best}`);
      // A word both languages share ("blog") stays English: the strip doesn't call an English word Malay.
      if (v.kind.endsWith('Word') && v.kind !== 'synonymWord' && v.kind !== 'typoWord') assert.equal(v.kind, `${lang}Word`, name);
    }
  }
  assert.equal(diagnose('/cari', ctx).best, '/search', '“cari” is Malay for search, not one letter off “cart”');
  assert.deepEqual(diagnose('/cari-tiket', ctx).also.map((o) => o.path), ['/tickets']);
  assert.equal(diagnose('/blog', ctx).kind, 'synonym');
  assert.equal(diagnose('/tickts', ctx).kind, 'typo');
});

test('red team: a slip on a missing feature, a copied bracket, half-English and emoji are read for what they are', () => {
  // One slip from a feature this site does not have is that feature, not the nearest real page.
  for (const [path, word] of [['/acount', 'account'], ['/prfile', 'profile'], ['/profle', 'profile'], ['/acounts', 'account'], ['/logn', 'login']]) {
    const v = diagnose(path, ctx);
    assert.equal(v.kind, 'absent', `${path} → ${v.kind}/${v.best}`);
    assert.equal(v.info.seg, word, path);
  }
  // "/cari)" copied out of a chat is Malay for search, not one letter off "cart".
  assert.equal(diagnose('/cari)', ctx).kind, 'msWord');
  assert.equal(diagnose('/cari)', ctx).best, '/search');
  assert.equal(diagnose('/cari)', ctx).info.seg, 'cari');
  // "/buy-tiket" is half English: only "tiket" is called Malay.
  assert.equal(diagnose('/buy-tiket', ctx).info.seg, 'tiket');
  assert.equal(diagnose('/buy-tiket', ctx).best, '/tickets');
  assert.equal(diagnose('/Pelakon', ctx).info.seg, 'Pelakon');
  // An emoji is one character but two JavaScript units: "/🎭/x" is an emoji, not somebody testing with "/x/y".
  assert.equal(diagnose(`/${encodeURIComponent('🎭')}/x`, ctx).kind, 'emoji');
  assert.equal(diagnose('/x/y', ctx).kind, 'testWord');
  // A trailing space from a pasted link is shown, not an invisible “ ”.
  assert.equal(diagnose('/tickets%20', ctx).info.char, '␣');
  assert.equal(diagnose('/tickets%20', ctx).best, '/tickets');
});

test('invisible characters are taken out before the address is read or shown; joiners that spell Hindi and emoji stay', () => {
  // Right-to-left override: without the cleaning, "stekcit" would be shown reading backwards.
  assert.equal(diagnose('/%E2%80%AEstekcit', ctx).path, '/stekcit');
  assert.deepEqual([diagnose('/tickets%E2%80%8B', ctx).kind, diagnose('/tickets%E2%80%8B', ctx).path], ['invisible', '/tickets']);
  assert.equal(diagnose('/%F0%9F%91%A8%E2%80%8D%F0%9F%91%A9%E2%80%8D%F0%9F%91%A7', ctx).path, '/👨‍👩‍👧');
  assert.equal(diagnose('/%E0%A4%95%E0%A5%8D%E2%80%8D%E0%A4%B7', ctx).path.length, 5);
  // Accents and full-width letters are read again in plain letters, but only a sure match counts.
  assert.deepEqual(diagnose('/t%C3%ADckets', ctx).info, { seg: 'tíckets', plain: 'tickets' });
  assert.equal(diagnose('/caf%C3%A9', ctx).kind, 'nonAscii');
});
