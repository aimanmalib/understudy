// Local server that behaves like the production nginx (deploy/nginx.conf): real pages answer 200, every other
// address answers 404 with the theatre, a trailing slash or .html on a real page redirects once with 301.
// No dependencies. Usage: npm start  →  http://localhost:4040/anything-you-like

import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createCallboard, handleNotes } from './api/callboard.mjs';
import { createHouse, handleHouse } from './api/house.mjs';

const root = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(root, 'dist');
const port = Number(process.env.PORT || 4040);
const { routes } = JSON.parse(await readFile(path.join(root, 'content/routes.json'), 'utf8'));
const pageFile = new Map(routes.map((r) => [r.path, r.file]));
// The call board (notes for the next lost visitor) lives in memory here; in production it is api/server.mjs.
const phrases = JSON.parse(await readFile(path.join(root, 'content/callboard.json'), 'utf8'));
const board = createCallboard({ phrases, gapMs: Number(process.env.CALLBOARD_GAP_MS ?? 20_000) });
// Today's house count, in memory too (production keeps it in a file: api/server.mjs).
const house = createHouse({ gapMs: Number(process.env.HOUSE_GAP_MS ?? 10_000) });
const STATIC = new Set(['/favicon.svg', '/favicon.ico', '/apple-touch-icon.png', '/site.webmanifest', '/robots.txt', '/llms.txt', '/sitemap.xml', '/og.jpg', '/sw.js']);
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml',
};
const SECURITY = {
  'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; manifest-src 'self'; worker-src 'self'; font-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), interest-cohort=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
};

function cacheFor(urlPath) {
  if (urlPath.startsWith('/assets/')) return 'public, max-age=31536000, immutable';
  if (urlPath === '/sw.js') return 'no-store';
  if (STATIC.has(urlPath)) return 'public, max-age=86400';
  return 'no-cache';
}

async function send(res, method, status, file, urlPath, extra = {}) {
  const body = await readFile(file);
  res.writeHead(status, {
    'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream',
    'Content-Length': body.length,
    'Cache-Control': cacheFor(urlPath),
    ...SECURITY,
    ...extra,
  });
  res.end(method === 'HEAD' ? undefined : body);
}

function redirect(res, location) {
  res.writeHead(301, { Location: location, 'Content-Length': 0, 'Cache-Control': 'no-cache', ...SECURITY });
  res.end();
}

async function isFile(p) {
  try {
    return (await stat(p)).isFile();
  } catch {
    return false;
  }
}

// Node's own limit for a request's headers is 16 KB: a longer address would get an empty 431. Production answers any
// length with the theatre (deploy/nginx.conf, error_page 414), so this one takes 1 MB.
const server = createServer({ maxHeaderSize: 1024 * 1024 }, async (req, res) => {
  const method = req.method || 'GET';
  const rawPath = (req.url || '/').split('?')[0];
  const notFound = () => send(res, method, 404, path.join(dist, '404.html'), rawPath, { 'X-Understudy': 'on stage tonight, playing the page you asked for' });
  try {
    if (rawPath === '/api/notes') return await handleNotes(req, res, board, SECURITY);
    if (rawPath === '/api/house') return await handleHouse(req, res, house, SECURITY);
    if (method !== 'GET' && method !== 'HEAD') {
      res.writeHead(405, { Allow: 'GET, HEAD', 'Content-Length': 0, ...SECURITY });
      return res.end();
    }
    if (pageFile.has(rawPath)) return send(res, method, 200, path.join(dist, pageFile.get(rawPath)), rawPath);
    if (rawPath === '/index.html') return redirect(res, '/');
    const html = rawPath.match(/^(\/[a-z]+)\.html$/);
    if (html && pageFile.has(html[1]) && html[1] !== '/') return redirect(res, html[1]);
    const slash = rawPath.match(/^(\/[a-z]+)\/$/);
    if (slash && pageFile.has(slash[1])) return redirect(res, slash[1]);
    if (STATIC.has(rawPath) || /^\/assets\/[\w./-]+$/.test(rawPath)) {
      const file = path.join(dist, rawPath);
      if (!rawPath.includes('..') && file.startsWith(dist) && (await isFile(file))) return send(res, method, 200, file, rawPath);
    }
    return notFound();
  } catch (err) {
    console.error(err);
    if (!res.headersSent) {
      res.writeHead(500, { 'Content-Type': 'text/plain' });
      res.end('server error');
    }
  }
});

server.listen(port, () => console.log(`The Understudy is on stage at http://localhost:${port}/ (try http://localhost:${port}/tickts)`));
