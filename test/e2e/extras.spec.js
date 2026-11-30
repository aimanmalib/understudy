// Three small extras: haptics (the knock and the telegraph key, felt in the hand), a secret role for the judges, and
// the director's commentary. Vibration is recorded by a stand-in for navigator.vibrate: Playwright's browsers have no
// motor, and WebKit (like Safari on iOS) has no navigator.vibrate at all.
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { watch, knockThrice } from './helpers.js';

// Every call to navigator.vibrate, in order: a pattern (a number or a list) or 0 to stop.
function recordVibrations() {
  window.__buzz = [];
  Object.defineProperty(Navigator.prototype, 'vibrate', { configurable: true, writable: true, value: (pattern) => (window.__buzz.push(pattern), true) });
}
const buzzes = (page) => page.evaluate(() => window.__buzz);
const felt = async (page) => (await buzzes(page)).filter((p) => p !== 0); // vibrations, not the stops

// One press of the telegraph key with Space, one with the pointer; the key itself shows each is down.
async function pressKey(page) {
  const key = page.locator('#tg-key');
  await key.focus();
  await page.keyboard.down(' ');
  await expect(key).toHaveClass(/is-down/);
  await page.keyboard.up(' ');
  // Wait for the key's answer to that press: it scrolls the prompt book, which would move the key from under the pointer.
  await expect(page.locator('#play-telegraph .tp-said')).not.toBeEmpty({ timeout: 6_000 });
  await key.hover();
  await page.mouse.down();
  await expect(key).toHaveClass(/is-down/);
  await page.mouse.up();
  await expect(key).not.toHaveClass(/is-down/);
}

test('haptics: three pulses for the knock, the key buzzes while it is held, and nothing buzzes on its own', async ({ page }) => {
  test.setTimeout(60_000);
  const problems = watch(page);
  await page.addInitScript(recordVibrations);
  await page.goto('/tickts');
  await page.waitForTimeout(400);
  expect(await buzzes(page)).toEqual([]);
  // Sound is off (the default): the knock is still felt, in time with the three knocks.
  await knockThrice(page);
  expect(await buzzes(page)).toEqual([[40, 480, 40, 480, 40]]);
  // A click on the curtain after the show is no knock: nothing.
  await page.locator('#stage').click({ position: { x: 20, y: 20 } });
  // The ghost light sends its Morse on its own: seen, never felt.
  await expect(page.locator('#script')).toContainText('It spells T-I-C-K-E-T-S', { timeout: 20_000 });
  await page.waitForTimeout(1500);
  expect(await buzzes(page)).toHaveLength(1);
  // The telegraph key: Space, then the pointer. Each press starts a buzz and letting go stops it.
  await pressKey(page);
  expect((await buzzes(page)).slice(1)).toEqual([1000, 0, 1000, 0]);
  expect(problems).toEqual([]);
});

test('haptics: Pause motion and reduced motion keep the phone still, and no vibration API is no problem', async ({ browser, page }) => {
  test.setTimeout(100_000); // three pages, three shows
  await page.addInitScript(recordVibrations);
  await page.goto('/tickts');
  await page.getByRole('button', { name: 'Pause motion' }).click();
  await knockThrice(page);
  await pressKey(page);
  expect(await felt(page)).toEqual([]);

  const still = await browser.newContext({ reducedMotion: 'reduce' });
  const quiet = await still.newPage();
  await quiet.addInitScript(recordVibrations);
  await quiet.goto('/tickts');
  await knockThrice(quiet);
  expect(await felt(quiet)).toEqual([]);
  await still.close();

  // No navigator.vibrate at all (Safari on iOS, and here Chromium with it taken away): the knock and the key work.
  const bare = await browser.newContext();
  const plain = await bare.newPage();
  const problems = watch(plain);
  await plain.addInitScript(() => { delete Navigator.prototype.vibrate; });
  await plain.goto('/tickts');
  expect(await plain.evaluate(() => 'vibrate' in navigator)).toBe(false);
  await knockThrice(plain);
  await pressKey(plain);
  expect(problems).toEqual([]);
  await bare.close();
});

test('a secret role for the judges: /judge plays a judge with a scorecard, and the programme hints at it', async ({ page }) => {
  test.setTimeout(60_000);
  const problems = watch(page);
  await page.goto('/shows');
  await expect(page.locator('#secret-hints')).toContainText('Someone in the front row with a clipboard and a pencil.');
  await page.goto('/judge');
  await knockThrice(page);
  await expect(page.locator('#stage')).toHaveClass(/is-secret/);
  await expect(page.locator('#easel-tonight')).toHaveText('SECRET ROLE');
  await expect(page.locator('#easel-by2')).toHaveText('the judge');
  await expect(page.locator('#costume-art')).toContainText('SCORECARD');
  await expect(page.locator('#script')).toContainText('Tonight I play a judge. Clipboard, pencil, very serious face.', { timeout: 15_000 });
  // Any judge, not a real one: no event's name or mark on the cardboard.
  expect(await page.locator('#costume-art').textContent()).not.toMatch(/hax|hackathon|404/i);
  // Found: the programme counts it and drops its hint.
  await page.goto('/shows');
  await expect(page.locator('#secret-list')).toContainText('judge');
  await expect(page.locator('#secret-hints')).not.toContainText('clipboard');
  // /judges plays the same role, and the line is in Malay and Hindi too.
  await page.goto('/judges');
  await expect(page.locator('#costume-art')).toContainText('SCORECARD');
  await page.locator('.lang[data-lang="ms"]').click();
  await expect(page.locator('#script')).toContainText('Malam ini saya melakonkan hakim.', { timeout: 15_000 });
  await page.locator('.lang[data-lang="hi"]').click();
  await expect(page.locator('#script')).toContainText('आज रात मैं जज बना हूँ।');
  expect(problems).toEqual([]);
});

// The commentary's labels: each inside the stage box, and none of them where a click lands.
const commentaryLayout = (page) => page.evaluate(() => {
  const stage = document.getElementById('stage').getBoundingClientRect();
  const labels = [...document.querySelectorAll('#stage .dc__cue')].map((el) => el.getBoundingClientRect());
  return {
    stage: stage.width,
    inside: labels.every((r) => r.left >= stage.left - 1 && r.right <= stage.right + 1 && r.top >= stage.top - 1 && r.bottom <= stage.bottom + 1),
    inTheWay: labels.filter((r) => document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)?.closest('.dc')).length,
    overflow: document.documentElement.scrollWidth - innerWidth,
    list: document.getElementById('dc-list')?.getBoundingClientRect().width ?? 0,
  };
});

test("director's commentary: labels on the stage, the same sentences as a list, clicks go through, remembered, and off leaves nothing", async ({ page }) => {
  test.setTimeout(90_000); // two reloads, two languages and an axe pass
  const problems = watch(page);
  await page.goto('/tickts');
  await knockThrice(page);
  const toggle = page.getByRole('button', { name: 'Commentary' });
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  const labels = page.locator('#stage .dc__cue');
  await expect(labels).toHaveCount(6);
  await expect(labels.locator('.dc__n')).toHaveText(['1', '2', '3', '4', '5', '6']);
  // Screen readers skip the stage (a picture): the same sentences are a list for them, in the same order.
  const list = page.getByRole('list', { name: "Director's commentary" });
  const said = await list.getByRole('listitem').allTextContents();
  expect(said).toHaveLength(6);
  expect(await labels.locator('.dc__text').allTextContents()).toEqual(said);
  expect(said[1]).toBe('The costume is cut from the words of your address: the same address always gets the same one.');
  // A big stage carries the sentences; a phone's stage keeps the numbers and shows the list under it.
  const layout = await commentaryLayout(page);
  expect(layout).toMatchObject({ inside: true, inTheWay: 0 });
  if (layout.stage >= 640) {
    await expect(labels.locator('.dc__text').first()).toBeVisible();
    expect(layout.list).toBeLessThanOrEqual(1);
  } else {
    await expect(labels.locator('.dc__text').first()).toBeHidden();
    await expect(list).toBeVisible();
  }
  // Clicks on label 2 land on the understudy underneath it: poked five times, it jumps out of its skin.
  for (let i = 0; i < 5; i += 1) await labels.nth(1).locator('.dc__n').click({ force: true });
  await expect(page.locator('#script')).toContainText('Poked five times', { timeout: 10_000 });
  const axe = await new AxeBuilder({ page }).analyze();
  expect(axe.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
  // In Malay too, without a reload.
  await page.locator('.lang[data-lang="ms"]').click();
  await expect(page.getByRole('list', { name: 'Ulasan pengarah' })).toContainText('Bulan kadbod ini dipotong');
  await expect(labels.nth(3)).toContainText('Bulan kadbod ini dipotong');
  await page.locator('.lang[data-lang="en"]').click();
  // Remembered, like Pause motion.
  await page.reload();
  await expect(page.getByRole('button', { name: 'Commentary' })).toHaveAttribute('aria-pressed', 'true');
  await expect(labels).toHaveCount(6);
  // Off leaves nothing behind, and stays off.
  await page.getByRole('button', { name: 'Commentary' }).click();
  await expect(page.getByRole('button', { name: 'Commentary' })).toHaveAttribute('aria-pressed', 'false');
  expect(await page.evaluate(() => document.querySelectorAll('[class*="dc"], #dc-list').length)).toBe(0);
  await page.reload();
  await expect(page.getByRole('button', { name: 'Commentary' })).toHaveAttribute('aria-pressed', 'false');
  expect(await page.evaluate(() => document.querySelectorAll('[class*="dc"], #dc-list').length)).toBe(0);
  expect(problems).toEqual([]);
});

test("director's commentary at 360 px, in Pause motion, and with the browser tools docked", async ({ page }) => {
  test.setTimeout(60_000);
  const problems = watch(page);
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/tickts');
  await page.getByRole('button', { name: 'Pause motion' }).click();
  await knockThrice(page);
  await page.getByRole('button', { name: 'Commentary' }).click();
  // Docked below (short and wide), docked to the side (narrow), and a phone: the labels stay on the stage, out of the
  // way of every click, and the page never scrolls sideways.
  for (const [width, height] of [[360, 740], [1366, 380], [860, 900]]) {
    await page.setViewportSize({ width, height });
    await expect(page.locator('#stage .dc__cue')).toHaveCount(6);
    const layout = await commentaryLayout(page);
    expect(layout, `${width}x${height}`).toMatchObject({ inside: true, inTheWay: 0, overflow: 0 });
    // Either the stage is big enough for the sentences, or the list under it is shown.
    if (layout.stage >= 640) await expect(page.locator('#stage .dc__text').first()).toBeVisible();
    else expect(layout.list, `${width}x${height}`).toBeGreaterThan(200);
  }
  // Pause motion: the labels are just there, nothing slides in.
  expect(await page.locator('#stage .dc__cue').first().evaluate((el) => getComputedStyle(el).animationName)).toBe('none');
  expect(problems).toEqual([]);
});
