import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readJson, readText } from './load.js';
import { createMemory } from '../../src/memory.js';
import { detectLanguage } from '../../src/i18n.js';
import { addressFrom, searchPages } from '../../src/pages.js';

const site = readJson('content/site.json');
const en = readJson('content/i18n/en.json');
const enLines = readJson('content/costumes/en.json').lines;

function flatten(obj, prefix = '') {
  const out = {};
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object') Object.assign(out, flatten(v, key));
    else out[key] = v;
  }
  return out;
}
const slots = (s) => [...String(s).matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',');

for (const lang of site.languages.filter((l) => l !== 'en')) {
  test(`${lang}: every English key is translated, with the same {slots}`, () => {
    const base = flatten(en);
    const other = flatten(readJson(`content/i18n/${lang}.json`));
    const missing = Object.keys(base).filter((k) => !(k in other));
    assert.deepEqual(missing, [], `missing in ${lang}`);
    for (const [k, v] of Object.entries(base)) {
      if (k === 'lang' || k === 'langName') continue;
      assert.equal(slots(other[k]), slots(v), `${lang} ${k}: slots differ`);
    }
  });

  test(`${lang}: every costume has lines, with the same {slots}`, () => {
    const lines = readJson(`content/costumes/${lang}.json`).lines;
    for (const [type, list] of Object.entries(enLines)) {
      assert.ok(Array.isArray(lines[type]) && lines[type].length > 0, `${lang} ${type}`);
      const want = new Set(list.map(slots));
      for (const l of lines[type]) assert.ok(want.has(slots(l)) || slots(l) === '', `${lang} ${type}: ${l}`);
    }
  });
}

test('costume lines: at least three per ordinary costume', () => {
  for (const type of ['pricing', 'article', 'login', 'shop', 'about', 'contact', 'docs', 'careers', 'events', 'generic', 'numbers', 'vault']) {
    assert.ok(enLines[type].length >= 3, type);
  }
});

test('nginx serves exactly the routes in content/routes.json', () => {
  const conf = readText('deploy/nginx.conf');
  const listed = conf.match(/location ~ \^\/\(([a-z|]+)\)\$/)[1].split('|').map((s) => `/${s}`).sort();
  const routes = readJson('content/routes.json').routes.map((r) => r.path).filter((p) => p !== '/').sort();
  assert.deepEqual(listed, routes);
  assert.match(conf, /error_page 404 \/404\.html;/);
  assert.match(conf, /location = \/404\.html \{\s+internal;/);
});

test('memory survives broken or missing storage', () => {
  const broken = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); }, removeItem() { throw new Error('denied'); } };
  const m = createMemory('k', 10, broken);
  assert.equal(m.recordVisit('/x', '/'), 1);
  assert.equal(m.forget(), false);
  const garbage = { getItem: () => '{not json', setItem() {}, removeItem() {} };
  assert.equal(createMemory('k', 10, garbage).load().visits, 0);
});

test('memory counts visits tonight and starts a new night after a long gap', () => {
  const store = new Map();
  const storage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: (k) => store.delete(k) };
  const m = createMemory('k', 3, storage);
  const t0 = Date.UTC(2026, 10, 29, 12);
  assert.equal(m.recordVisit('/a', '/', t0), 1);
  assert.equal(m.recordVisit('/b', '/', t0 + 1000), 2);
  assert.equal(m.recordVisit('/c', '/', t0 + 2000), 3);
  assert.equal(m.recordVisit('/d', '/', t0 + 3000), 4);
  assert.equal(m.load().lost.length, 3);
  assert.equal(m.recordVisit('/e', '/', t0 + 7 * 3600 * 1000), 1);
  m.forget();
  assert.equal(m.load().visits, 0);
});

test('memory keeps the roles seen, once each, across nights', () => {
  const store = new Map();
  const storage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: (k) => store.delete(k) };
  const m = createMemory('k', 3, storage);
  m.markSeen('pricing');
  m.markSeen('pricing');
  m.markSeen('skull');
  assert.deepEqual(m.load().seen, ['pricing', 'skull']);
  m.recordVisit('/x', '/', Date.UTC(2026, 11, 1));
  assert.deepEqual(m.load().seen, ['pricing', 'skull']);
});

test('language detection: stored choice, then browser languages, else English', () => {
  assert.equal(detectLanguage(['en', 'ms', 'hi'], 'hi', ['ms-MY']), 'hi');
  assert.equal(detectLanguage(['en', 'ms', 'hi'], null, ['ms-MY', 'en']), 'ms');
  assert.equal(detectLanguage(['en', 'ms', 'hi'], null, ['en-GB', 'hi']), 'en');
  assert.equal(detectLanguage(['en', 'ms', 'hi'], 'xx', ['fr-FR']), 'en');
});

test('try-an-address turns typing into a path on this site', () => {
  assert.equal(addressFrom('tickts'), '/tickts');
  assert.equal(addressFrom('/a b/c'), '/a%20b/c');
  assert.equal(addressFrom('https://evil.example/x'), '/x');
  assert.equal(addressFrom('//evil.example'), '/evil.example');
});

test('search matches names, descriptions and synonyms', () => {
  const routes = readJson('content/routes.json').routes;
  const synonyms = readJson('content/synonyms.json');
  const describe = (p) => `${en.pages[p]} ${en.searchPage.descriptions[p]}`;
  assert.deepEqual(searchPages('pricing', routes, describe, synonyms), ['/tickets']);
  assert.deepEqual(searchPages('privacy', routes, describe, synonyms).sort(), ['/notes', '/tickets']);
  assert.equal(searchPages('', routes, describe, synonyms).length, routes.length);
});
