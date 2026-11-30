// The house count: how many shows started here today (the UTC day), counting the one just starting. Nothing about
// anyone is kept: the file holds one number for one day ({ day, today }); the gap that stops a reload from counting
// twice lives in memory only, keyed like the call board's, and is let go once it has passed. A cap per minute keeps
// a script from running the number up fast. Used by the production API (api/server.mjs) and the local server
// (server.js). No dependencies.
import { readFileSync, writeFileSync, renameSync } from 'node:fs';

const dayOf = (ms) => new Date(ms).toISOString().slice(0, 10);

export function createHouse({ file = null, now = () => Date.now(), gapMs = 10_000, perMinute = 60 } = {}) {
  let day = dayOf(now());
  let today = 0;
  if (file) {
    try {
      const saved = JSON.parse(readFileSync(file, 'utf8'));
      if (saved?.day === day && Number.isSafeInteger(saved.today) && saved.today > 0) today = saved.today;
    } catch {
      today = 0; // missing or unreadable: the day starts again from an empty house
    }
  }
  // Who started a show in the last gap: two small maps swapped every gap, so an address is dropped soon after.
  let recent = new Map();
  let older = new Map();
  let since = now();
  let minute = { start: 0, count: 0 };

  function rollOver(at) {
    const d = dayOf(at);
    if (d === day) return;
    day = d;
    today = 0;
  }

  function lastSeen(key, at) {
    if (at - since >= gapMs) {
      older = at - since >= 2 * gapMs ? new Map() : recent;
      recent = new Map();
      since = at;
    }
    const last = recent.get(key) ?? older.get(key) ?? -Infinity;
    if (recent.size < 5000) recent.set(key, at);
    return last;
  }

  function save() {
    if (!file) return;
    try {
      writeFileSync(`${file}.tmp`, JSON.stringify({ day, today }));
      renameSync(`${file}.tmp`, file);
    } catch {
      // The count goes on in memory; a full disk is no reason to spoil the show.
    }
  }

  return {
    /** Shows started today. */
    count() {
      rollOver(now());
      return today;
    },
    /** A show starts for `key`. Counted unless the same key started one within the gap, or this minute is full. */
    open(key = 'anyone') {
      const at = now();
      rollOver(at);
      if (at - lastSeen(key, at) < gapMs) return { counted: false, today };
      if (at - minute.start >= 60_000) minute = { start: at, count: 0 };
      if (minute.count >= perMinute) return { counted: false, today };
      minute.count += 1;
      today += 1;
      save();
      return { counted: true, today };
    },
  };
}

/** GET (read) and POST (a show starts) on /api/house. POST must be JSON, so other sites can't count without asking. */
export async function handleHouse(req, res, house, headers = {}) {
  const send = (status, body, extra = {}) => {
    const json = JSON.stringify(body);
    res.writeHead(status, {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'Content-Length': Buffer.byteLength(json),
      ...headers,
      ...extra,
    });
    res.end(json);
  };
  if (req.method === 'GET' || req.method === 'HEAD') return send(200, { today: house.count() });
  if (req.method !== 'POST') return send(405, { error: 'method' }, { Allow: 'GET, HEAD, POST' });
  if (!/^application\/json\b/i.test(req.headers['content-type'] || '')) return send(415, { error: 'json-only' });
  if (Number(req.headers['content-length']) > 64) return send(413, { error: 'too-big' });
  let size = 0;
  const parts = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 64) return send(413, { error: 'too-big' });
    parts.push(chunk);
  }
  try {
    JSON.parse(Buffer.concat(parts).toString('utf8') || '{}');
  } catch {
    return send(400, { error: 'invalid' });
  }
  const key = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'anyone');
  // Counted or not (a reload within the gap, a busy minute), the answer is the same: today's house.
  return send(200, { today: house.open(key).today });
}
