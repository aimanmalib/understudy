// Three small extras: haptics (the knock and the telegraph key, felt in the hand), a secret role for the judges, and
// the director's commentary. Vibration is recorded by a stand-in for navigator.vibrate: Playwright's browsers have no
// motor, and WebKit (like Safari on iOS) has no navigator.vibrate at all.
import { test, expect } from '@playwright/test';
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
