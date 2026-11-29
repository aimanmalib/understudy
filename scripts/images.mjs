// Regenerate the raster images in public/ from the site itself: favicon.ico (32 px), apple-touch-icon.png (180 px)
// and og.jpg (1200×630 social card, the real stage with a costume on). Needs a build and the local server:
//   npm run build && (node server.js &) && node scripts/images.mjs
import { chromium } from 'playwright';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const base = process.env.BASE_URL || 'http://localhost:4040';
const svg = await readFile(path.join(root, 'public/favicon.svg'), 'utf8');

function ico(png) {
  const header = Buffer.alloc(22);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(1, 4);
  header.writeUInt8(32, 6);
  header.writeUInt8(32, 7);
  header.writeUInt8(0, 8);
  header.writeUInt8(0, 9);
  header.writeUInt16LE(1, 10);
  header.writeUInt16LE(32, 12);
  header.writeUInt32LE(png.length, 14);
  header.writeUInt32LE(22, 18);
  return Buffer.concat([header, png]);
}

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  for (const [size, file, radius] of [[32, 'favicon.ico', '7px'], [180, 'apple-touch-icon.png', '0']]) {
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(`<html><body style="margin:0;background:transparent"><div style="width:${size}px;height:${size}px;border-radius:${radius};overflow:hidden">${svg.replace('<svg ', `<svg width="${size}" height="${size}" `)}</div></body></html>`);
    const png = await page.screenshot({ omitBackground: true, clip: { x: 0, y: 0, width: size, height: size } });
    await writeFile(path.join(root, 'public', file), file.endsWith('.ico') ? ico(png) : png);
  }

  // Social card: dress the real stage, then lay it out at 1200×630 next to the title.
  const stagePage = await browser.newPage({ viewport: { width: 1366, height: 900 } });
  await stagePage.goto(`${base}/our-pricing-plans`);
  await stagePage.evaluate(() => localStorage.setItem('understudy.v1', JSON.stringify({ v: 1, visits: 1, last: Date.now(), lost: [] })));
  await stagePage.goto(`${base}/our-pricing-plans`);
  await stagePage.waitForTimeout(800);
  const stageSvg = await stagePage.$eval('.stage__svg', (el) => el.outerHTML);
  const cssFile = await stagePage.$eval('link[rel=stylesheet]', (el) => el.getAttribute('href'));
  const css = await readFile(path.join(root, 'dist', cssFile), 'utf8');
  const card = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  // Serve the card from the site's own origin (fonts are fetched with CORS) without the site's CSP (inline styles).
  const html = `<html><head><base href="${base}/assets/"><meta charset="utf-8"><style>${css}
    body{margin:0;width:1200px;height:630px;overflow:hidden;background:#0d0a09;display:grid;grid-template-columns:780px 1fr;align-items:center}
    .art{width:780px;height:630px;display:flex;align-items:center}
    .art svg{width:780px;height:auto}
    .copy{padding:0 40px 0 34px}
    .k{font:700 15px/1.3 var(--sans);letter-spacing:.3em;text-transform:uppercase;color:#d4b06a;margin:0 0 14px}
    h1{font:400 70px/.95 var(--display);margin:0 0 18px;color:#efe8da}
    .c{font:400 104px/1 var(--display);color:#ffd98a;margin:0 0 8px}
    p{font:italic 26px/1.35 var(--serif);color:#efe8da;margin:0}
    *{animation:none!important;transition:none!important}
  </style></head><body class="is-404"><div class="art stage is-open is-instant">${stageSvg}</div><div class="copy"><p class="k">a haunted-theatre 404</p><div class="c">404</div><h1>The Understudy</h1><p>When a page doesn't show up, its understudy goes on.</p></div></body></html>`;
  await card.route(`${base}/__social-card`, (route) => route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: html }));
  await card.goto(`${base}/__social-card`);
  await card.evaluate(() => document.fonts.ready);
  await card.waitForTimeout(300);
  await card.screenshot({ path: path.join(root, 'public/og.jpg'), type: 'jpeg', quality: 86 });
  console.log('wrote public/favicon.ico, public/apple-touch-icon.png, public/og.jpg');
} finally {
  await browser.close();
}
