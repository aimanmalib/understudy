// The call board's store: notes for the next lost visitor, made only of phrase ids from content/callboard.json, so
// nothing anyone pins can be unkind, and every note reads in every language. Used by the production API
// (api/server.mjs) and by the local server (server.js). No dependencies.
import { readFileSync, writeFileSync, renameSync } from 'node:fs';

export function createCallboard({ phrases, file = null, now = () => Date.now(), gapMs = 20_000, perMinute = 30 }) {
  const templates = new Set(phrases.templates);
  const words = new Set(phrases.words);
  const keep = phrases.keep || 200;
  const valid = (n) => Boolean(n) && templates.has(n.t) && words.has(n.w) && Number.isFinite(n.at);
  let notes = [];
  if (file) {
    try {
      const saved = JSON.parse(readFileSync(file, 'utf8'));
      notes = Array.isArray(saved) ? saved.filter(valid).slice(-keep) : [];
    } catch {
      notes = [];
    }
  }
  const lastBy = new Map();
  let minute = { start: 0, count: 0 };

  function save() {
    if (!file) return;
    writeFileSync(`${file}.tmp`, JSON.stringify(notes));
    renameSync(`${file}.tmp`, file);
  }

  return {
    /** The newest notes first. */
    list(n = phrases.show || 5) {
      return notes.slice(-n).reverse();
    },
    /** Pin a note. { ok: true } or { ok: false, error: 'invalid' | 'slow-down' | 'busy' | 'same' }. */
    pin(note, key = 'anyone') {
      const { t, w } = note || {};
      if (!templates.has(t) || !words.has(w)) return { ok: false, error: 'invalid' };
      const at = now();
      if (at - (lastBy.get(key) ?? -Infinity) < gapMs) return { ok: false, error: 'slow-down' };
      if (at - minute.start > 60_000) minute = { start: at, count: 0 };
      if (minute.count >= perMinute) return { ok: false, error: 'busy' };
      const last = notes[notes.length - 1];
      if (last && last.t === t && last.w === w) return { ok: false, error: 'same' };
      if (lastBy.size > 5000) lastBy.clear();
      lastBy.set(key, at);
      minute.count += 1;
      notes.push({ t, w, at });
      if (notes.length > keep) notes = notes.slice(-keep);
      save();
      return { ok: true };
    },
  };
}

/** GET and POST /api/notes on a node:http request. POST must be JSON (so other sites can't post without asking). */
export async function handleNotes(req, res, board, headers = {}) {
  const send = (status, body) => {
    const json = JSON.stringify(body);
    res.writeHead(status, {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'Content-Length': Buffer.byteLength(json),
      ...headers,
    });
    res.end(json);
  };
  if (req.method === 'GET' || req.method === 'HEAD') return send(200, { notes: board.list() });
  if (req.method !== 'POST') return send(405, { error: 'method' });
  if (!/^application\/json\b/i.test(req.headers['content-type'] || '')) return send(415, { error: 'json-only' });
  let raw = '';
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 512) return send(413, { error: 'too-big' });
  }
  let body = null;
  try {
    body = JSON.parse(raw);
  } catch {
    return send(400, { ok: false, error: 'invalid' });
  }
  const key = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'anyone');
  const result = board.pin(body, key);
  // A refused pin (too soon, the same note, a busy minute) is a normal answer, not an error: 200 with ok:false.
  const status = result.ok ? 201 : result.error === 'invalid' ? 400 : 200;
  return send(status, { ...result, notes: board.list() });
}
