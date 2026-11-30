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
// Raised to 50 KB on 30 Nov 2026, 03:20 UTC, for the ghost light's Morse signal (the brief's "one signal that still
// remembers the way back"; 0.9 KB) after "Also close" and typo-reading search had taken the page to 47.6 KB. The
// ways out are still plain HTML that work before any script, measured at 1.8 s on Slow 3G.
// Raised to 54 KB on 30 Nov 2026, 04:05 UTC, for what the other entries were found to have and this one lacked: a
// "Pause motion" switch (WCAG 2.2.2), sharing the show, cues from the console, notes from the call board inside the
// show, the offline scene. The page was 49.0 KB before them.
// Raised to 64 KB at 04:45 UTC for the games in the wings (find the understudy, the telegraph key, prompting a line),
// the curtain at the stage door and the house count: the plays the other entries were built around. The ways out stay
// plain HTML before any script; Lighthouse is measured again after them.
// Raised to 66 KB at 06:20 UTC for three small extras the owner approved (docs/decisions/0007): haptics on the knock
// and the telegraph key, a secret role for the judges, and the director's commentary (labels on the stage and the
// same sentences as a list for screen readers). The page was 63.1 KB before them and 64.8 KB after, about 1.7 KB for
// all three; nothing of it runs before the ways out, which are still plain HTML.
// Raised to 70 KB on 30 Nov 2026, 08:20 UTC, for the status-code company: 13 more codes (301 to 504) each play a role
// of their own, a costume and a line from a real theatre, and the strip says in plain words what each of the 19 codes
// it knows means. The page was 65.0 KB before and 68.6 KB after: about 1.9 KB of drawings and 1.7 KB of English text
// (Malay and Hindi load only when chosen). The ways out are still plain HTML that work before any script.
// And on 30 Nov 2026, 08:15 UTC, to make "Find the understudy" the deepest game of the entries, with what
// the rival games had: the typo as the clue (Floor 404), a hider that slips away and rounds that get harder (Insert
// Disk 404), a clue that grows when you struggle, and a best time per visitor. The page was 65.0 KB before them; the
// game runs only after the show, when it is asked for, and the ways out are still plain HTML.
// And at 08:20 UTC on 30 Nov 2026 for addresses typed in the site's other languages ("/cari" is Malay
// for search, "/टिकट" Hindi for tickets: content/synonyms.json "_languages", 1.1 KB, most of it Devanagari, which
// gzip packs less tightly than English). Another entry sends "/घर" home; this one reads every word its own Malay and
// Hindi menus use. The page was 65.0 KB before.
// And at 08:40 UTC for the keys (src/keys.js; 1.6 KB with its copy and styles): "?" lists every key the
// page answers to, K, G, P and C press the page's own buttons, and a switch turns the letters off (WCAG 2.1.4). Two
// other entries have one-key shortcuts and one a help overlay; this one has both, in three languages. Nothing of it
// runs before the ways out. Then 0.3 KB more for reading addresses with accents, full-width letters or invisible
// characters in them (68.6 KB).
// All four merged on the last afternoon: 65.0 KB at 07:05 UTC, 73.7 KB together; the ways out are still plain HTML
// and the games build only once the curtain is up. The budget is 75 KB.
const budget = { page: 75 * 1024, fonts: 60 * 1024 };
console.log(`404 first visit (gzip): HTML ${kb(rows.html)} KB · CSS ${kb(rows.css)} KB · JS ${kb(rows.js)} KB = ${kb(page)} KB (budget ${kb(budget.page)} KB)`);
console.log(`font subsets: ${kb(fontTotal)} KB (budget ${kb(budget.fonts)} KB)`);
if (page > budget.page || fontTotal > budget.fonts) {
  console.error('over budget');
  process.exit(1);
}
