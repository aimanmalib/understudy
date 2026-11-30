// The things around the show added on the last morning: the ghost light's Morse, short windows with the browser tools
// docked below, pausing motion, sharing, cues from the console, the call board inside the show, the network going
// down, the programme's links, and leaving through the stage door.
import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { watch, knockThrice } from './helpers.js';

test('after the show, the ghost light spells the way out in Morse', async ({ page }) => {
  test.setTimeout(60_000);
  const problems = watch(page);
  await page.goto('/tickts');
  await knockThrice(page);
  await expect(page.locator('#script')).toContainText('It spells T-I-C-K-E-T-S', { timeout: 20_000 });
  await expect(page.locator('#morse')).toBeVisible();
  await expect(page.locator('#morse .morse__ch')).toHaveCount(7);
  // The light flickers the dots and dashes, and the letters come up as they are complete.
  await expect(page.locator('#ghostlight')).toHaveClass(/is-signal-off/);
  await expect(page.locator('#morse .morse__letter.on').first()).toHaveText('T', { timeout: 5_000 });
  expect(problems).toEqual([]);
});

test('reduced motion: the Morse tape is printed at once and the ghost light does not flicker', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/our-pricing-plans');
  await knockThrice(page);
  await expect(page.locator('#script')).toContainText('It spells T-I-C-K-E-T-S', { timeout: 10_000 });
  await expect(page.locator('#morse .morse__letter.on')).toHaveCount(7);
  await page.waitForTimeout(1200);
  await expect(page.locator('#ghostlight')).not.toHaveClass(/is-signal-off/);
  const result = await new AxeBuilder({ page }).analyze();
  expect(result.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
});

test('browser tools docked below (a short window): the whisper stays on the stage, or is left out', async ({ browser }) => {
  for (const [width, height, shown] of [[1366, 400, true], [1280, 330, false]]) {
    const page = await browser.newPage({ viewport: { width, height } });
    await page.goto('/tickts');
    await expect(page.locator('#psst')).toBeAttached({ timeout: 6_000 });
    const box = await page.evaluate(() => {
      const s = document.getElementById('stage').getBoundingClientRect();
      const p = document.getElementById('psst').getBoundingClientRect();
      return { inside: p.left >= s.left && p.right <= s.right && p.top >= s.top && p.bottom <= s.bottom, area: p.width * p.height, stage: s.width * s.height };
    });
    if (shown) {
      expect(box.inside, `${width}x${height}`).toBe(true);
      expect(box.area / box.stage, `${width}x${height}`).toBeLessThan(0.25);
    } else {
      expect(box.area, `${width}x${height}`).toBe(0);
    }
    await page.close();
  }
});

test('pause motion from the page: nothing moves, the Morse tape is printed at once, and the choice is remembered', async ({ page }) => {
  await page.goto('/tickts');
  const motion = page.getByRole('button', { name: 'Pause motion' });
  await expect(motion).toHaveAttribute('aria-pressed', 'false');
  await motion.click();
  await expect(motion).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('html')).toHaveClass(/is-still/);
  await knockThrice(page);
  await expect(page.locator('#script')).toContainText('It spells T-I-C-K-E-T-S', { timeout: 10_000 });
  await expect(page.locator('#morse .morse__letter.on')).toHaveCount(7);
  const running = await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length);
  expect(running).toBe(0);
  await expect(page.locator('#ghostlight')).not.toHaveClass(/is-signal-off/);
  await page.reload();
  await expect(page.locator('html')).toHaveClass(/is-still/);
});

test('share tonight\'s show, and cues from the console for whoever opened it', async ({ page, context, browserName }) => {
  const logs = [];
  page.on('console', (m) => logs.push(m.text()));
  await page.goto('/tickts');
  await page.evaluate(() => globalThis.understudy.help());
  await page.evaluate(() => globalThis.understudy.knock());
  await expect(page.locator('#stage')).toHaveClass(/is-open/);
  await page.evaluate(() => globalThis.understudy.lights(100, 60, 100));
  await expect(page.locator('#fader-house')).toHaveValue('100');
  expect(logs.join('\n')).toContain('understudy.knock()');
  expect(logs.join('\n')).toContain('Places, please');
  // Away from the tab during the show, the title keeps the broadcast going.
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { value: true, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect(page).toHaveTitle(/Still on air/);
  if (browserName !== 'chromium') return; // clipboard permissions are a Chromium feature in Playwright
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.evaluate(() => Object.defineProperty(navigator, 'share', { value: undefined, configurable: true }));
  await page.getByRole('button', { name: "Share tonight's show" }).click();
  await expect(page.locator('#share-status')).toContainText('Copied');
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toContain('went on as a cardboard pricing page');
  expect(copied).toContain('T-I-C-K-E-T-S');
  expect(copied).toContain('/tickts');
});

test('later visits: a note from the call board drifts into the show; SOS and five pokes get answers', async ({ page }) => {
  test.setTimeout(60_000);
  await page.goto('/lost-before');
  await page.goto('/lost-again'); // the second visit opens at once
  await expect(page.locator('#stage')).toHaveClass(/is-open/);
  await expect(page.locator('#script')).toContainText('Someone who got lost here before wrote', { timeout: 25_000 });
  await page.keyboard.type('sos');
  await expect(page.locator('#script')).toContainText('S-O-S');
  for (let i = 0; i < 5; i += 1) await page.locator('#flat-board').click({ force: true });
  await expect(page.locator('#script')).toContainText('Poked five times');
});

test('the network goes down mid-show: the lights die, the ghost light stays, the show goes on', async ({ page, context, browserName }) => {
  test.skip(browserName === 'webkit', 'Playwright WebKit does not fire offline events reliably');
  await page.goto('/tickts');
  await knockThrice(page);
  await context.setOffline(true);
  await expect(page.locator('#script')).toContainText('The network goes down');
  await expect(page.locator('#stage')).toHaveClass(/is-power-cut/);
  await context.setOffline(false);
  await expect(page.locator('#script')).toContainText('The network comes back');
});

test('the programme links an address for every role, and leaving the 404 by a link comes through the stage door', async ({ page }) => {
  await page.goto('/shows');
  await expect(page.locator('.roles .role-try a')).toHaveCount(17);
  await expect(page.locator('.roles .role-try a').first()).toHaveAttribute('href', '/our-pricing-plans');
  await expect(page.locator('#secret-hints li')).toHaveCount(15); // a hint for every secret role not found yet
  await expect(page.locator('#status-hints li')).toHaveCount(17); // and a riddle for every status code
  await expect(page.locator('#status-hints')).toContainText('Short and stout: a status code.');
  await page.goto('/tickts');
  await page.getByRole('link', { name: 'Go to Tickets' }).click();
  await expect(page).toHaveURL(/\/tickets$/);
  await expect(page.locator('.arrival')).toContainText('You came through the stage door from /tickts');
  const result = await new AxeBuilder({ page }).analyze();
  expect(result.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
});

test('keep your ticket stub: tonight\'s show at this address, saved as a file', async ({ page }) => {
  await page.goto('/tickts');
  await knockThrice(page);
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Keep your ticket stub' }).click()]);
  expect(download.suggestedFilename()).toBe('understudy-ticket-tickts.svg');
  const svg = readFileSync(await download.path(), 'utf8');
  expect(svg).toContain('ADMIT ONE');
  expect(svg).toContain('/tickts');
  expect(svg).toContain('TICKETS');
  await expect(page.locator('#share-status')).toContainText('ticket stub');
  await download.saveAs('test-results/ticket-tickts.svg');
});

test('the playbill lists the addresses you lost tonight, and where each one leads', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#home-lost')).toBeHidden();
  await page.goto('/tickts');
  await page.goto('/');
  await expect(page.locator('#home-lost')).toBeVisible();
  await expect(page.locator('#home-lost-list li').first()).toContainText('/tickts leads to Tickets');
  await expect(page.locator('#home-lost-list a').first()).toHaveAttribute('href', '/tickets');
});

test('red team: the skip link is not the stage door, focus is never under the cue, search reads a short typo', async ({ page }) => {
  await page.goto('/cast');
  await page.goto('/tickts');
  await page.keyboard.press('Tab');
  await expect(page.locator('.skip')).toBeFocused();
  await page.keyboard.press('Enter');
  await page.goto('/cast');
  await expect(page.locator('.arrival')).toHaveCount(0); // the skip link (#exits) is not leaving through the stage door
  await page.goto('/search?q=shoe');
  await expect(page.locator('#results-title')).toContainText('The closest');
  await expect(page.locator('#results li:visible')).toHaveCount(2); // Shows and Tickets
});

test('red team: after the knock, Tab through the book never lands under the sticky cue', async ({ page, browserName }) => {
  test.skip(browserName === 'webkit', 'WebKit on iOS has no Tab key');
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto('/tickts');
  await page.locator('#knock').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#stage')).toHaveClass(/is-open/);
  for (let i = 0; i < 6; i += 1) {
    await page.keyboard.press('Tab');
    const hidden = await page.evaluate(() => {
      const el = document.activeElement;
      const cue = document.getElementById('book-more');
      if (!el || !cue || cue.hidden || !cue.contains(el) === false) return false;
      const a = el.getBoundingClientRect();
      const b = cue.getBoundingClientRect();
      return a.bottom > b.top + 4 && a.top < b.bottom && a.right > b.left && a.left < b.right;
    });
    expect(hidden, `tab ${i + 1}`).toBe(false);
  }
});

test('after the show the understudy whispers an invitation to the hunt, and a tap on it starts the game', async ({ page }) => {
  test.setTimeout(60_000);
  const problems = watch(page);
  await page.goto('/tickts');
  await knockThrice(page);
  const invite = page.locator('#invite');
  await expect(invite).toBeVisible({ timeout: 25_000 });
  await expect(invite).toHaveAttribute('aria-hidden', 'true');
  // The slip is the size of its words (on a phone it once stretched down from the top of the stage), and it never
  // covers the EXIT sign, the stage's own way out.
  const fit = await invite.evaluate((slip) => {
    const words = document.createRange();
    words.selectNodeContents(slip);
    const r = slip.getBoundingClientRect();
    const exit = document.getElementById('exit-sign').getBoundingClientRect();
    return { spare: r.height - words.getBoundingClientRect().height, overExit: r.left < exit.right && r.right > exit.left && r.top < exit.bottom && r.bottom > exit.top };
  });
  expect(fit.spare).toBeLessThan(30);
  expect(fit.overExit).toBe(false);
  await invite.click();
  await expect(invite).toHaveCount(0);
  await expect(page.locator('#play-hunt button').first()).toBeHidden(); // the round has started: its start button steps aside
  expect(problems).toEqual([]);
});
