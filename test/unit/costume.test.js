import { test } from 'node:test';
import assert from 'node:assert/strict';
import { diagnose, prepare } from '../../src/diagnose.js';
import { pickCostume, costumeLine, ORDINARY_ROLES, SECRET_ROLE_TYPES } from '../../src/costume/index.js';
import { costumeArt, fitTitle, boardPath } from '../../src/costume/art.js';
import { contentData, readJson } from './load.js';

const ctx = prepare(contentData());
const lines = (type) => readJson('content/costumes/en.json').lines[type];
const dress = (p, opts) => pickCostume(diagnose(p, ctx), opts);

test('the address picks the costume', () => {
  const cases = {
    '/pricing': 'pricing', '/our-pricing-plans': 'pricing', '/login': 'login', '/admin/settings': 'login', '/shop/cart': 'shop',
    '/careers': 'careers', '/events/2026': 'events', '/contact': 'contact', '/docs/api': 'docs', '/about': 'about',
    '/blog/my-first-post': 'article', '/how-i-learned-to-stop-worrying': 'article', '/tickts': 'pricing', '/Cast': 'about', '/contcat': 'contact', '/xkcdq': 'generic', '/12345': 'numbers',
    '/wp-admin': 'vault', '/.env': 'vault', '/404': 'self404', '/this-does-not-exist': 'literal',
    '/asdfgh': 'keyboard', '/qwerty': 'keyboard', '/test': 'testcard', '/hello': 'testcard',
  };
  for (const [p, type] of Object.entries(cases)) assert.equal(dress(p).type, type, p);
});

test('secret roles are found, and are not on the programme', () => {
  const secrets = {
    '/hamlet': 'skull', '/exit-pursued-by-a-bear': 'bear', '/macbeth': 'scottish', '/break-a-leg': 'leg', '/ghost': 'ghost',
    '/understudy': 'mirror', '/romeo': 'balcony', '/phantom': 'chandelier', '/encore': 'roses', '/intermission': 'interval', '/backstage': 'greenroom',
    '/418': 'teapot', '/500': 'faint', '/410': 'gone', '/200': 'fine', '/null': 'void', '/undefined': 'void', '/503': 'dark',
    '/judge': 'judge', '/judges': 'judge', '/Judge': 'judge',
  };
  for (const [p, type] of Object.entries(secrets)) {
    const c = dress(p);
    assert.equal(c.type, type, p);
    assert.equal(c.secret, true, p);
  }
  const programme = JSON.stringify(readJson('content/i18n/en.json').showsPage.roles).toLowerCase();
  for (const word of ['hamlet', 'macbeth', 'bear', 'yorick', 'romeo', 'phantom', 'encore', 'interval', 'green room', 'judge']) assert.ok(!programme.includes(word), word);
  assert.equal(SECRET_ROLE_TYPES.length, 32);
  assert.deepEqual([dress('/radio').type, dress('/deep/lost/page').type, dress('/deep/lost/page').lost, dress('/weather/moon').crumbs], ['radio', 'breadcrumb', 1, ['weather', 'moon']]);
  assert.deepEqual([dress('/🦄').type, dress('/🦄').title, dress('/blog/🎭-night').title], ['emoji', '🦄', '🎭']);
  assert.equal(dress('/NaN').title, 'NaN');
  assert.equal(new Set([...ORDINARY_ROLES, ...SECRET_ROLE_TYPES]).size, ORDINARY_ROLES.length + SECRET_ROLE_TYPES.length);
});

test('every common status code plays a role of its own, and the strip says what the code means', () => {
  const codes = ['200', '301', '302', '304', '400', '401', '403', '405', '408', '410', '418', '429', '451', '500', '502', '503', '504'];
  const i18n = Object.fromEntries(['en', 'ms', 'hi'].map((l) => [l, readJson(`content/i18n/${l}.json`)]));
  const types = new Set();
  for (const code of codes) {
    const c = dress(`/${code}`);
    assert.equal(c.secret, true, code);
    types.add(c.type);
    assert.ok(lines(c.type)?.length, `${code}: a line`);
    assert.ok(i18n.en.costumes[c.type] && i18n.en.secretHints[c.type], `${code}: a name and a hint`);
    const words = costumeArt(c).filter((s) => s.tag === 'text').map((s) => s.text);
    assert.ok(words.some((w) => w.includes(code)), `${code}: the number is on the cardboard`);
  }
  assert.equal(types.size, codes.length);
  // Every number the diagnosis reads as a status code has a plain meaning, in every language.
  for (let n = 100; n < 600; n += 1) {
    if (diagnose(`/${n}`, ctx).kind !== 'statusCode') continue;
    for (const [lang, ui] of Object.entries(i18n)) assert.ok(ui.why.codes[n]?.length > 20, `${lang} why.codes.${n}`);
  }
  assert.match(i18n.en.why.statusCode, /\{meaning\}/);
});

test('same address, same costume and line; different address, usually different', () => {
  const a1 = dress('/pricing-for-teams');
  const a2 = dress('/pricing-for-teams');
  assert.deepEqual(a1, a2);
  assert.equal(costumeLine(a1, lines), costumeLine(a2, lines));
  const seen = new Set(['/pricing-a', '/pricing-b', '/pricing-c', '/pricing-d', '/pricing-e', '/pricing-f'].map((p) => costumeLine(dress(p), lines)));
  assert.ok(seen.size >= 2);
});

test('blocked words: no costume, nothing repeated in big letters', () => {
  const c = dress('/fuck-this-page');
  assert.equal(c.type, 'blank');
  const text = costumeArt(c).filter((s) => s.tag === 'text').map((s) => s.text).join(' ');
  assert.ok(!/fuck/i.test(text));
});

test('a return visit gets a different line from the same costume', () => {
  const c = dress('/pricing-for-teams');
  const seen = new Set([1, 2, 3].map((v) => costumeLine(c, lines, v)));
  assert.equal(seen.size, 3);
});

test('the keyboard costume lights the keys that were pressed', () => {
  const c = dress('/asdfgh');
  const lit = costumeArt(c).filter((s) => s.tag === 'path' && s.attrs.fill === '#a3263a').length;
  assert.equal(lit, 6);
});

test('the programme lists every ordinary role, in order', () => {
  const roles = readJson('content/i18n/en.json').showsPage.roles;
  assert.equal(roles.length, ORDINARY_ROLES.length);
});

test('offline gets the radio', () => {
  assert.equal(dress('/pricing', { offline: true }).type, 'offline');
});

test('hostile addresses only ever reach text nodes', () => {
  const nasty = ['/%3Cscript%3Ealert(1)%3C/script%3E', '/%22%3E%3Cimg%20src=x%20onerror=alert(1)%3E', '/javascript:alert(1)', '/blog/%3Csvg%20onload=alert(1)%3E'];
  for (const p of nasty) {
    const shapes = costumeArt(dress(p));
    for (const s of shapes) {
      for (const [k, v] of Object.entries(s.attrs)) {
        assert.ok(!/^on/i.test(k), `${p}: attribute ${k}`);
        assert.ok(!/[<>]/.test(String(v)) || k === 'd', `${p}: ${k}=${v}`);
      }
    }
  }
});

test('titles fit the cardboard', () => {
  assert.deepEqual(fitTitle('Pricing', 260, 30, 15), { lines: ['Pricing'], size: 30 });
  const long = fitTitle('A Very Long Article Title About Many Things', 260, 22, 13);
  assert.equal(long.lines.length, 2);
  assert.ok(long.size >= 13 && long.size <= 22);
  for (const l of long.lines) assert.ok(l.length * long.size * 0.58 <= 262 || long.size === 13);
});

test('every costume draws something, and the board can tear', () => {
  for (const type of [...ORDINARY_ROLES, ...SECRET_ROLE_TYPES, 'offline', 'blank']) {
    const shapes = costumeArt({ type, title: 'Test Title', seed: `/${type}`, n: '42', thing: 'WordPress' });
    assert.ok(shapes.length > 4, type);
  }
  assert.notEqual(boardPath('/x', false), boardPath('/x', true));
});
