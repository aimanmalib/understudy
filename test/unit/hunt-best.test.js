// What the theatre remembers (src/memory.js): the best time at "Find the understudy" is kept, and only a sane one.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createMemory } from '../../src/memory.js';

function store() {
  const items = new Map();
  return { getItem: (k) => items.get(k) ?? null, setItem: (k, v) => items.set(k, String(v)), removeItem: (k) => items.delete(k) };
}

test('the best time at "Find the understudy" survives the next visit', () => {
  const memory = createMemory('k', 10, store());
  assert.equal(memory.load().huntBest, null);
  memory.set('huntBest', 4);
  memory.recordVisit('/tickts', '/tickets');
  memory.markSeen('ticket');
  assert.equal(memory.load().huntBest, 4);
});

test('a best time that is not a whole number of seconds is dropped', () => {
  for (const bad of [0, -3, 2.5, '4', null, 'x', {}]) {
    const storage = store();
    storage.setItem('k', JSON.stringify({ v: 1, huntBest: bad }));
    assert.equal(createMemory('k', 10, storage).load().huntBest, null, JSON.stringify(bad));
  }
});
