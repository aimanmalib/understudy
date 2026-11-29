// Size budget for the first visit to a missing page: the 404 HTML plus the CSS and JS it loads, gzip-compressed, and
// the two font subsets. Fails (exit 1) when a budget is exceeded. Run after a build: npm run build && node scripts/size.mjs
import { readFileSync, readdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const html = readFileSync(path.join(dist, '404.html'));
const asset = (re) => readdirSync(path.join(dist, 'assets')).find((f) => re.test(f));
const css = readFileSync(path.join(dist, 'assets', asset(/^style\..*\.css$/)));
const js = readFileSync(path.join(dist, 'assets', asset(/^app\..*\.js$/)));
const fonts = readdirSync(path.join(dist, 'assets', 'fonts')).map((f) => readFileSync(path.join(dist, 'assets', 'fonts', f)).length);
const kb = (n) => Math.round(n / 102.4) / 10;
const gz = (b) => gzipSync(b, { level: 9 }).length;
const rows = { html: gz(html), css: gz(css), js: gz(js) };
const page = rows.html + rows.css + rows.js;
const fontTotal = fonts.reduce((a, b) => a + b, 0);
// 40 KB until 29 Nov 2026, 16:00 UTC. Raised then to 45 KB, and at 17:45 UTC to 48 KB, for the status-code and emoji
// roles, the curtain whisper, the spoken lines, the console ghost, the call board, the secrets and the on-air tab:
// the page went from 39.1 KB to 45.2 KB. Most of the script is the English copy (about 7 KB) and the costumes.
const budget = { page: 48 * 1024, fonts: 60 * 1024 };
console.log(`404 first visit (gzip): HTML ${kb(rows.html)} KB · CSS ${kb(rows.css)} KB · JS ${kb(rows.js)} KB = ${kb(page)} KB (budget ${kb(budget.page)} KB)`);
console.log(`font subsets: ${kb(fontTotal)} KB (budget ${kb(budget.fonts)} KB)`);
if (page > budget.page || fontTotal > budget.fonts) {
  console.error('over budget');
  process.exit(1);
}
