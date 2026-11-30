// The house count: when the curtain goes up the page counts the show in (POST /api/house), and the prompt book says
// how many people got lost here today, counting you, in the reader's language. The API answers JSON and takes only
// JSON; when it can't be reached, the page says nothing at all.
import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';
import { watch, knockThrice } from './helpers.js';

const base = process.env.BASE_URL || `http://localhost:${process.env.PORT || 4041}`;
const live = Boolean(process.env.BASE_URL);

test('after the knock the prompt book counts the house, in English and then in Malay', async ({ page }) => {
  test.setTimeout(60_000);
  const problems = watch(page);
  const posted = page.waitForRequest((r) => r.url().endsWith('/api/house') && r.method() === 'POST');
  await page.goto('/tickts');
  await knockThrice(page);
  const request = await posted;
  expect(request.headers()['content-type']).toBe('application/json');
  expect(request.postData()).toBe('{}'); // nothing about the visitor goes up
  const line = page.locator('#play-house .house');
  await expect(line).toHaveText(/^Today's house: \d[\d,]* lost visitors?, /);
  // A beat in the script, once the show's own lines are out.
  await expect(page.locator('#script')).toContainText(/counts heads by the light of the EXIT sign: \d[\d,]* today, counting you/, { timeout: 25_000 });
  await page.locator('.lang[data-lang="ms"]').click();
  await expect(line).toHaveText(/^Penonton hari ini: \d[\d,]* pelawat sesat, /);
  await expect(page.locator('#script')).toContainText(/tanda KELUAR: \d[\d,]* hari ini, termasuk anda/);
  expect(problems).toEqual([]);
});

test('the ticket stub carries this show\'s number once the house is counted', async ({ page }) => {
  const problems = watch(page);
  await page.goto('/tickts');
  await knockThrice(page);
  await expect(page.locator('#play-house .house')).toBeVisible();
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Keep your ticket stub' }).click()]);
  const svg = readFileSync(await download.path(), 'utf8');
  const shown = (await page.locator('#play-house .house').textContent()).match(/\d[\d,]*/)[0];
  expect(svg).toContain(`PERFORMANCE No. ${shown}`);
  expect(problems).toEqual([]);
});

test('the house count API answers JSON, counts only a JSON POST, and refuses the rest', async ({ request }) => {
  const res = await request.get(`${base}/api/house`);
  expect(res.status()).toBe(200);
  expect(res.headers()['content-type']).toContain('application/json');
  expect(res.headers()['cache-control']).toBe('no-store');
  expect(res.headers()['set-cookie']).toBeUndefined();
  expect(Number.isSafeInteger((await res.json()).today)).toBe(true);
  // A form or a plain-text POST from another site would need no preflight: refused, and not counted.
  const plain = await request.post(`${base}/api/house`, { data: '{}', headers: { 'Content-Type': 'text/plain' } });
  expect(plain.status()).toBe(415);
  const form = await request.post(`${base}/api/house`, { data: 'today=9999', headers: { 'Content-Type': 'application/x-www-form-urlencoded' } });
  expect(form.status()).toBe(415);
  if (live) return; // never count a show on the live site from a test
  const json = await request.post(`${base}/api/house`, { data: {} });
  expect(json.status()).toBe(200);
  expect((await json.json()).today).toBeGreaterThan(0);
});

test.describe('when the house count is out of reach', () => {
  // A service worker sits between the page and the network; Playwright can only stub requests without it.
  test.use({ serviceWorkers: 'block' });

  // The show goes on to its Morse signal, the ways out are there, and the house manager never speaks.
  async function saysNothing(page) {
    await expect(page.locator('#script')).toContainText('It spells T-I-C-K-E-T-S', { timeout: 25_000 });
    await page.waitForTimeout(4_000); // past the moment the house manager's beat would have come
    await expect(page.locator('#play-house')).toBeEmpty();
    await expect(page.locator('#play-house')).toBeHidden();
    await expect(page.locator('#script')).not.toContainText('EXIT sign');
    await expect(page.getByRole('link', { name: 'Go to Tickets' }).first()).toBeVisible();
  }

  test('the request is blocked: no line, and nothing from the page in the console', async ({ page }) => {
    test.setTimeout(60_000);
    const problems = watch(page);
    await page.route('**/api/house', (r) => r.abort());
    const tried = page.waitForEvent('requestfailed', (r) => r.url().endsWith('/api/house'));
    await page.goto('/tickts');
    await knockThrice(page);
    await tried;
    await saysNothing(page);
    // A request the test itself cut off is reported by the browser's own network layer (Chromium: "Failed to load
    // resource: net::ERR_FAILED"), whatever the page does. Out in the world the cases below are what happens, and
    // they are silent; here, that one browser line aside, nothing.
    const browserReport = /^console: Failed to load resource: .* @ https?:\/\/[^/]+\/api\/house$/;
    expect(problems.filter((p) => !browserReport.test(p))).toEqual([]);
    expect(problems.length).toBeLessThanOrEqual(1);
  });

  test('the API is slow (over two seconds): the page stops waiting and says nothing', async ({ page }) => {
    test.setTimeout(60_000);
    const problems = watch(page);
    await page.route('**/api/house', async (r) => {
      await new Promise((ok) => setTimeout(ok, 3_000));
      await r.fulfill({ status: 200, contentType: 'application/json', body: '{"today":37}' }).catch(() => {});
    });
    await page.goto('/tickts');
    await knockThrice(page);
    await saysNothing(page);
    expect(problems).toEqual([]);
  });

  test('the API is down (nginx answers an empty 204): the page says nothing', async ({ page }) => {
    test.setTimeout(60_000);
    const problems = watch(page);
    await page.route('**/api/house', (r) => r.fulfill({ status: 204, body: '' }));
    await page.goto('/tickts');
    await knockThrice(page);
    await saysNothing(page);
    expect(problems).toEqual([]);
  });

  test('offline: the page does not even ask', async ({ page, context, browserName }) => {
    test.skip(browserName === 'webkit', 'Playwright WebKit does not report offline to the page reliably');
    test.setTimeout(60_000);
    const problems = watch(page);
    const asked = [];
    page.on('request', (r) => { if (r.url().endsWith('/api/house')) asked.push(r.method()); });
    await page.goto('/tickts');
    await context.setOffline(true);
    await knockThrice(page);
    await saysNothing(page);
    expect(asked).toEqual([]);
    // The call board (src/callboard.js) still tries /api/notes offline, and the browser reports that; not the house.
    expect(problems.filter((p) => !/ @ http:\/\/[^/]+\/api\/notes$/.test(p))).toEqual([]);
  });
});
