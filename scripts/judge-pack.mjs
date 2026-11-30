// Screenshots for docs/JUDGE-PACK.md: one picture of the live site for each thing the judges check.
// Run against the live site after a deploy: node scripts/judge-pack.mjs [base URL]. Writes docs/media/judge/*.jpg.
import { chromium, webkit, devices } from 'playwright';
import { mkdirSync } from 'node:fs';

const base = process.argv[2] || 'https://understudy.sasateguh.com';
const out = new URL('../docs/media/judge/', import.meta.url).pathname;
mkdirSync(out, { recursive: true });
const shot = (page, name) => page.screenshot({ path: `${out}${name}.jpg`, type: 'jpeg', quality: 82 });
const knock = async (page) => {
  await page.locator('#knock').click();
  await page.locator('#stage.is-open').waitFor();
};

const browser = await chromium.launch();
const fresh = async (opts = {}) => (await browser.newContext({ viewport: { width: 1366, height: 768 }, ...opts })).newPage();
const scenes = [
  ['01-first-screen', async (p) => { await p.goto(`${base}/tickts`); await p.waitForTimeout(2200); }],
  ['02-also-close', async (p) => { await p.goto(`${base}/shoe`); await p.waitForTimeout(1500); }],
  ['03-the-show', async (p) => { await p.goto(`${base}/our-pricing-plans`); await knock(p); await p.waitForTimeout(5000); }],
  ['04-morse', async (p) => { await p.goto(`${base}/tickts`); await knock(p); await p.waitForFunction(() => document.querySelectorAll('#morse .morse__letter.on').length === 7, null, { timeout: 40000 }); }],
  ['05-teapot', async (p) => { await p.goto(`${base}/418`); await knock(p); await p.waitForTimeout(4500); }],
  ['06-breadcrumb', async (p) => { await p.goto(`${base}/deep/lost/page`); await knock(p); await p.waitForTimeout(4500); }],
  ['07-hindi', async (p) => { await p.goto(`${base}/tickts`); await p.locator('.lang[data-lang="hi"]').click(); await p.waitForTimeout(1500); }],
  ['08-curtain-call', async (p) => { for (const a of ['/a-1', '/b-2', '/c-3', '/d-4']) await p.goto(`${base}/lost${a}`); await p.goto(`${base}/the-final-act`); await p.waitForTimeout(3000); }],
  ['09-programme', async (p) => { await p.goto(`${base}/shows`); await p.waitForTimeout(800); }],
  ['10-search-typo', async (p) => { await p.goto(`${base}/search?q=tickts`); await p.waitForTimeout(800); }],
  ['11-pause-motion', async (p) => { await p.goto(`${base}/tickts`); await p.locator('#motion').click(); await knock(p); await p.waitForTimeout(3500); }],
  ['12-stage-door', async (p) => { await p.goto(`${base}/tickts`); await p.getByRole('link', { name: /Go to Tickets/ }).click(); await p.waitForTimeout(1500); }],
  // The plays wait below the lighting desk once the show is over: the cue at the foot of the book takes you there (until
  // then the book follows the script, so this waits for the ghost light's Morse, which comes after the show).
  ['14-the-plays', async (p) => {
    await p.goto(`${base}/tickts`); await knock(p);
    await p.locator('#morse').waitFor({ state: 'visible', timeout: 40000 }); await p.waitForTimeout(1500);
    // A DOM click, as a visitor's: Playwright's own click scrolls the book first, and that scroll hides the cue.
    if (await p.locator('#book-more').isVisible()) await p.evaluate(() => document.getElementById('book-more').click());
    else await p.evaluate(() => document.getElementById('desk').scrollIntoView({ block: 'start' }));
    await p.waitForTimeout(1200);
  }],
  ['15-find-the-understudy', async (p) => {
    await p.goto(`${base}/tickts`); await knock(p);
    await p.getByRole('button', { name: 'Find the understudy' }).click();
    await p.locator('#stage.is-hunting').waitFor();
    await p.locator('#stage').scrollIntoViewIfNeeded();
    const b = await p.locator('#stage').boundingBox();
    await p.mouse.move(b.x + b.width * 0.38, b.y + b.height * 0.55, { steps: 8 });
    await p.waitForTimeout(900);
  }],
  ['16-telegraph', async (p) => { await p.goto(`${base}/tickts`); await knock(p); const f = p.getByLabel('Or type the letters'); await f.fill('cast'); await f.press('Enter'); await p.locator('#play-telegraph').scrollIntoViewIfNeeded(); await p.waitForTimeout(1500); }],
  ['17-line', async (p) => {
    await p.goto(`${base}/tickts`); await knock(p);
    await p.locator('#play-prompter').getByRole('button', { name: 'Prompt the understudy' }).click();
    await p.getByLabel('The address of the way out').fill('/tickets');
    await p.locator('#play-prompter').getByRole('button', { name: 'Prompt', exact: true }).click();
    await p.locator('#play-prompter').scrollIntoViewIfNeeded(); await p.waitForTimeout(1200);
  }],
  ['18-invitation', async (p) => { await p.goto(`${base}/tickts`); await knock(p); await p.locator('#invite').waitFor({ timeout: 30000 }); await p.locator('#stage').scrollIntoViewIfNeeded(); await p.waitForTimeout(800); }],
  ['19-curtain', async (p) => { await p.goto(`${base}/tickts`); await p.waitForTimeout(1500); await p.getByRole('link', { name: /Go to Tickets/ }).click(); await p.waitForTimeout(300); }],
  ['21-judge', async (p) => { await p.goto(`${base}/judge`); await knock(p); await p.waitForTimeout(4500); }],
  ['23-status-451', async (p) => { await p.goto(`${base}/451`); await knock(p); await p.waitForTimeout(4500); }],
  ['22-commentary', async (p) => { await p.goto(`${base}/tickts`); await knock(p); await p.locator('#commentary').click(); await p.waitForTimeout(1500); }],
];
for (const [name, act] of scenes) {
  const page = await fresh();
  await act(page);
  await shot(page, name);
  await page.context().close();
  console.log(name);
}
await browser.close();
const wk = await webkit.launch();
const ctx = await wk.newContext({ ...devices['iPhone 13'] });
const phone = await ctx.newPage();
await phone.goto(`${base}/tickts`);
await phone.waitForTimeout(2200);
await shot(phone, '13-phone-first-screen');
console.log('13-phone-first-screen');
await knock(phone);
await phone.locator('#plays').waitFor();
await phone.locator('#plays').scrollIntoViewIfNeeded();
await phone.waitForTimeout(600);
await shot(phone, '20-phone-plays');
console.log('20-phone-plays');
await wk.close();
