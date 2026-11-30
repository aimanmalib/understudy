import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { mkdtempSync, rmSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { readJson } from './load.js';
import { createHouse, handleHouse } from '../../api/house.mjs';

const at = (iso) => Date.parse(iso);

test('house count: every language has the same lines, each with a {heads} slot', () => {
  const [en, ...others] = ['en', 'ms', 'hi'].map((l) => readJson(`content/i18n/${l}.json`).house);
  assert.deepEqual(Object.keys(en).sort(), ['countDir', 'one', 'other', 'performance']);
  for (const lang of [en, ...others]) {
    assert.deepEqual(Object.keys(lang).sort(), Object.keys(en).sort());
    for (const line of Object.values(lang)) assert.match(line, /\{heads\}/);
  }
});

test('house count: a new UTC day starts from an empty house', () => {
  let clock = at('2026-11-30T23:59:50Z');
  const house = createHouse({ now: () => clock, gapMs: 0 });
  assert.equal(house.open('a').today, 1);
  assert.equal(house.open('b').today, 2);
  clock = at('2026-12-01T00:00:01Z');
  assert.equal(house.count(), 0);
  assert.deepEqual(house.open('a'), { counted: true, today: 1 });
});

test('house count: a reload within the gap does not count twice; another visitor does', () => {
  let clock = 1_000_000;
  const house = createHouse({ now: () => clock, gapMs: 10_000 });
  assert.deepEqual(house.open('a'), { counted: true, today: 1 });
  clock += 4_000;
  assert.deepEqual(house.open('a'), { counted: false, today: 1 });
  assert.deepEqual(house.open('b'), { counted: true, today: 2 });
  clock += 9_000; // still reloading within ten seconds of the last try: still the same show
  assert.equal(house.open('a').counted, false);
  clock += 10_001;
  assert.deepEqual(house.open('a'), { counted: true, today: 3 });
  clock += 60_000; // long gone: the address is no longer remembered at all
  assert.deepEqual(house.open('a'), { counted: true, today: 4 });
});

test('house count: a busy minute is capped, so a script cannot run the number up fast', () => {
  let clock = 0;
  const house = createHouse({ now: () => clock, perMinute: 3 });
  for (const key of ['a', 'b', 'c']) assert.equal(house.open(key).counted, true);
  assert.deepEqual(house.open('d'), { counted: false, today: 3 });
  clock = 60_000;
  assert.deepEqual(house.open('e'), { counted: true, today: 4 });
});

test('house count: kept in a file as one number for one day; a missing, corrupt or old file starts at zero', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'house-'));
  try {
    const file = path.join(dir, 'house.json');
    const clock = at('2026-11-30T12:00:00Z');
    const a = createHouse({ file, now: () => clock, gapMs: 0 });
    assert.equal(a.count(), 0);
    a.open('203.0.113.7');
    a.open('198.51.100.9');
    const saved = readFileSync(file, 'utf8');
    assert.deepEqual(JSON.parse(saved), { day: '2026-11-30', today: 2 });
    assert.doesNotMatch(saved, /203\.0|198\.51/); // nothing about anyone, only the number
    assert.equal(createHouse({ file, now: () => clock }).count(), 2);
    for (const bad of ['{not json', '', 'null', '[]', '{"day":"2026-11-30","today":-4}', '{"day":"2026-11-30","today":"9"}', '{"day":"2026-11-29","today":50}']) {
      writeFileSync(file, bad);
      assert.equal(createHouse({ file, now: () => clock }).count(), 0, bad);
    }
    // A file that can't be written: the count goes on in memory.
    const stuck = createHouse({ file: path.join(dir, 'missing-folder', 'house.json'), now: () => clock, gapMs: 0 });
    assert.equal(stuck.open('a').today, 1);
    assert.equal(stuck.open('b').today, 2);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('house count over HTTP: GET reads, a JSON POST counts, anything else is refused', async () => {
  const house = createHouse({ gapMs: 10_000 });
  const server = http.createServer((req, res) => handleHouse(req, res, house));
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const url = `http://127.0.0.1:${server.address().port}/api/house`;
  const post = (body, type = 'application/json') => fetch(url, { method: 'POST', headers: { 'Content-Type': type }, body });
  try {
    let res = await fetch(url);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('cache-control'), 'no-store');
    assert.equal(res.headers.get('set-cookie'), null);
    assert.deepEqual(await res.json(), { today: 0 });
    res = await post('{}');
    assert.deepEqual([res.status, await res.json()], [200, { today: 1 }]);
    res = await post('{}'); // the same visitor again at once: answered, not counted
    assert.deepEqual([res.status, await res.json()], [200, { today: 1 }]);
    res = await post('{}', 'text/plain');
    assert.deepEqual([res.status, await res.json()], [415, { error: 'json-only' }]);
    res = await post('not json');
    assert.equal(res.status, 400);
    res = await post(JSON.stringify({ pad: 'x'.repeat(80) }));
    assert.equal(res.status, 413);
    res = await fetch(url, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: '{}' });
    assert.equal(res.status, 405);
    assert.equal(res.headers.get('allow'), 'GET, HEAD, POST');
    res = await fetch(url, { method: 'DELETE' });
    assert.equal(res.status, 405);
    assert.deepEqual(await (await fetch(url)).json(), { today: 1 });
  } finally {
    server.close();
  }
});
