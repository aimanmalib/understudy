// The call board API on understudy.sasateguh.com: one route, /api/notes, behind the site's nginx. The notes are kept
// in one JSON file (CALLBOARD_FILE). No dependencies; the phrases come from callboard.json, copied from content/.
import http from 'node:http';
import { readFileSync } from 'node:fs';
import { createCallboard, handleNotes } from './callboard.mjs';

const phrases = JSON.parse(readFileSync(new URL('./callboard.json', import.meta.url), 'utf8'));
const board = createCallboard({ phrases, file: process.env.CALLBOARD_FILE || null });
const port = Number(process.env.PORT || 8090);

http
  .createServer((req, res) => {
    if (new URL(req.url, 'http://x').pathname !== '/api/notes') {
      res.writeHead(404, { 'Content-Length': 0 });
      res.end();
      return;
    }
    handleNotes(req, res, board).catch(() => {
      if (!res.headersSent) res.writeHead(500, { 'Content-Length': 0 });
      res.end();
    });
  })
  .listen(port, () => console.log(`call board listening on :${port}`));
