// Measurement only: Lighthouse refuses to audit a document whose status is 404 (ERRORED_DOCUMENT_REQUEST), so this
// serves the built dist/404.html (and its assets) with status 200 on http://localhost:4050, gzipped like the host.
//   npm run build && node scripts/serve-404-as-200.mjs && npx lighthouse@13.6.0 http://localhost:4050/tickts
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.json': 'application/json', '.ico': 'image/x-icon', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
createServer(async (req, res) => {
  const p = req.url.split('?')[0];
  const asset = p.startsWith('/assets/') || /^\/(favicon\.(svg|ico)|sw\.js|site\.webmanifest|apple-touch-icon\.png)$/.test(p);
  const file = asset && !p.includes('..') ? path.join(dist, p) : path.join(dist, '404.html');
  try {
    const body = zlib.gzipSync(await readFile(file));
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Content-Encoding': 'gzip', 'Cache-Control': asset ? 'max-age=31536000' : 'no-cache' });
    res.end(body);
  } catch {
    res.writeHead(404);
    res.end();
  }
}).listen(4050, () => console.log('404.html served with status 200 at http://localhost:4050/ (measurement only)'));
