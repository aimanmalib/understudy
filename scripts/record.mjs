// The first scripted take of the screen recording (29 November). The submitted take was recorded the same way against
// the live site, with the browser's Network panel and curl added. The caption bar is a recording aid, not the site.
//   BASE_URL=https://understudy.sasateguh.com node scripts/record.mjs   (writes docs/media/video/, which git ignores)
import { chromium } from 'playwright';
import { mkdir, rename, readdir, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const base = process.env.BASE_URL || 'http://localhost:4040';
const shown = process.env.SHOWN_HOST || 'understudy.sasateguh.com';
const out = path.join(root, 'docs/media/video');
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, recordVideo: { dir: out, size: { width: 1280, height: 720 } } });
const page = await context.newPage();
const wait = (ms) => page.waitForTimeout(ms);

async function caption(address, text) {
  await page.evaluate(([a, t]) => {
    let bar = document.getElementById('rec-caption');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'rec-caption';
      Object.assign(bar.style, {
        position: 'fixed', left: '0', right: '0', bottom: '0', zIndex: '99', padding: '10px 18px',
        background: 'rgba(8,6,5,.92)', borderTop: '1px solid #4a3a2e', color: '#efe8da',
        font: '600 17px/1.35 system-ui, sans-serif', display: 'flex', gap: '16px', alignItems: 'baseline',
      });
      const url = document.createElement('code');
      url.id = 'rec-url';
      Object.assign(url.style, { color: '#ffd98a', font: '600 16px ui-monospace, monospace', whiteSpace: 'nowrap' });
      const note = document.createElement('span');
      note.id = 'rec-note';
      bar.append(url, note);
      document.body.append(bar);
    }
    document.getElementById('rec-url').textContent = a;
    document.getElementById('rec-note').textContent = t;
  }, [address, text]);
}

async function visit(p, text) {
  await page.goto(`${base}${p}`);
  await caption(`${shown}${p}`, text);
}

await visit('/tickts', 'A typo. Status 404. The first screen says what went wrong and offers the way out.');
await wait(5000);
await caption(`${shown}/tickts`, 'Want the show? In old theatres, three knocks start it.');
await page.click('#knock');
await wait(2700);
await caption(`${shown}/tickts`, 'The understudy plays the page you wanted, in cardboard, then drops the act.');
await wait(8500);
await page.evaluate(() => document.querySelector('.book').scrollIntoView({ block: 'end', behavior: 'smooth' }));
await wait(1500);
await page.click('#pull');
await caption(`${shown}/tickts`, 'Pull the costume off: there was never a page behind it.');
await wait(3500);
await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' }));
await wait(1000);
await visit('/wp-admin', 'A robot looking for WordPress gets a polite answer. Second visit tonight: no knocking.');
await wait(6000);
await visit('/our-pricing-plans', '"pricing" lives at Tickets here. Third visit: the cardboard starts to tear.');
await wait(6000);
await visit('/notes/2019/old-post', 'Fourth visit: the understudy hands you a marker. The way home is always first.');
await wait(5000);
await page.click('.lang[data-lang="hi"]');
await caption(`${shown}/notes/2019/old-post`, 'Lost in three languages: English, Bahasa Melayu, हिंदी.');
await wait(4500);
await page.click('.lang[data-lang="en"]');
await visit('/hamlet', 'Some roles are not on the programme. Fifth visit: a curtain call of tonight\'s lost addresses.');
await wait(5500);
await visit('/the-scottish-play', 'Every missing address answers 404. Keyboard, screen reader, reduced motion, offline.');
await wait(5000);

const video = page.video();
await context.close();
await browser.close();
const file = await video.path();
await rename(file, path.join(out, 'raw.webm'));
for (const f of await readdir(out)) if (f !== 'raw.webm') await rm(path.join(out, f), { force: true });
console.log(path.join(out, 'raw.webm'));
