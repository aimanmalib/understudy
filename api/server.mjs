// The API on understudy.sasateguh.com, behind the site's nginx: /api/notes (the call board, kept in CALLBOARD_FILE)
// and /api/house (today's house count, kept in HOUSE_FILE, by default house.json beside the call board's file).
// No dependencies; the phrases come from callboard.json, copied from content/.
import http from 'node:http';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { createCallboard, handleNotes } from './callboard.mjs';
import { createHouse, handleHouse } from './house.mjs';

const phrases = JSON.parse(readFileSync(new URL('./callboard.json', import.meta.url), 'utf8'));
const board = createCallboard({ phrases, file: process.env.CALLBOARD_FILE || null });
const boardFile = process.env.CALLBOARD_FILE;
const house = createHouse({
  file: process.env.HOUSE_FILE || (boardFile ? path.join(path.dirname(boardFile), 'house.json') : null),
  gapMs: Number(process.env.HOUSE_GAP_MS || 10_000),
  perMinute: Number(process.env.HOUSE_PER_MINUTE) || 60, // never uncapped by a typo
});
const port = Number(process.env.PORT || 8090);

http
  .createServer((req, res) => {
    const route = String(req.url || '').split('?')[0];
    const handle = route === '/api/notes' ? handleNotes(req, res, board) : route === '/api/house' ? handleHouse(req, res, house) : null;
    if (!handle) {
      res.writeHead(404, { 'Content-Length': 0 });
      res.end();
      return;
    }
    handle.catch(() => {
      if (!res.headersSent) res.writeHead(500, { 'Content-Length': 0 });
      res.end();
    });
  })
  .listen(port, () => console.log(`call board and house count listening on :${port}`));
