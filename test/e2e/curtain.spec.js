// The curtain at the stage door: leaving the 404 by one of its links drops the velvet, and the page reached opens
// behind it as it rises. Never under reduced motion, never for a modified click, never left behind by Back.
// And the strip's "Also close" says why each other page is close.
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { watch, knockThrice } from './helpers.js';

// Every curtain made on any page of this tab is written down in sessionStorage (it survives the navigation), so a
// test can tell "it fell, then it rose" from "it never appeared" without racing a 420 ms animation. The rise is either
// the fallen curtain carried over by a cross-document view transition, or one drawn by the page reached.
async function noteCurtains(page) {
  await page.addInitScript(() => {
    const note = (word) => sessionStorage.setItem('curtains', `${sessionStorage.getItem('curtains') || ''}${word} `);
    new MutationObserver((records) => {
      for (const r of records) {
        for (const n of r.addedNodes) {
          if (!n.classList?.contains('door-curtain')) continue;
          // Decoration only: a curtain that screen readers could reach is written down as such, and fails the test.
          note(`${n.classList.contains('is-rising') ? 'rise' : 'fall'}${n.getAttribute('aria-hidden') === 'true' ? '' : '(not-hidden)'}`);
        }
      }
    }).observe(document, { childList: true, subtree: true });
    window.addEventListener('pagereveal', (e) => {
      e.viewTransition?.ready.then(() => {
        const rising = document.getAnimations().some((a) => a.animationName === 'door-rise' && String(a.effect?.pseudoElement).includes('door-curtain'));
        if (rising) note('rise');
      }, () => {});
    });
  });
}
const curtains = (page) => page.evaluate(() => sessionStorage.getItem('curtains') || '');

test('leaving by "Go to Tickets": the curtain falls, and rises on Tickets with the arrival line', async ({ page }) => {
  const problems = watch(page);
  await noteCurtains(page);
  await page.goto('/tickts');
  await page.getByRole('link', { name: 'Go to Tickets' }).click();
  await expect(page).toHaveURL(/\/tickets$/, { timeout: 15_000 }); // generous: build servers run several suites at once
  await expect(page.locator('.arrival')).toContainText('You came through the stage door from /tickts');
  await expect(page.locator('.door-curtain')).toHaveCount(0); // risen, and gone from the page
  // The rise is noted once the view transition is ready, which may be a frame after the page script has run.
  await expect.poll(() => curtains(page)).toBe('fall rise ');
  expect(problems).toEqual([]);
});

// The curtain holds the page for 420 ms (GO_MS); the rest of the measured wait is the test machine's own event loop,
// which on a shared, busy host has added up to 260 ms. Under a second still says the visitor is never kept waiting.
test('Enter on a way out still works, and the curtain keeps it waiting less than a second', async ({ page }) => {
  const problems = watch(page);
  await page.goto('/tickts');
  await page.evaluate(() => {
    document.addEventListener('keydown', () => sessionStorage.setItem('down', String(performance.timeOrigin + performance.now())), { capture: true });
    window.addEventListener('beforeunload', () => sessionStorage.setItem('go', String(performance.timeOrigin + performance.now())));
  });
  await page.locator('#exit-best').focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/tickets$/, { timeout: 15_000 });
  const waited = await page.evaluate(() => Number(sessionStorage.getItem('go')) - Number(sessionStorage.getItem('down')));
  expect(waited).toBeGreaterThan(0);
  expect(waited).toBeLessThan(1000);
  expect(problems).toEqual([]);
});

test('reduced motion: no curtain on either side, the browser just goes', async ({ page }) => {
  const problems = watch(page);
  await noteCurtains(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/tickts');
  await page.getByRole('link', { name: 'Go to Tickets' }).click();
  await expect(page).toHaveURL(/\/tickets$/, { timeout: 15_000 });
  await expect(page.locator('.arrival')).toContainText('You came through the stage door from /tickts');
  expect(await curtains(page)).toBe('');
  // The page's own "Pause motion" switch does the same.
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/shoe');
  await page.getByRole('button', { name: 'Pause motion' }).click();
  await page.getByRole('link', { name: 'Go to Shows' }).click();
  await expect(page).toHaveURL(/\/shows$/, { timeout: 15_000 });
  await expect(page.locator('.arrival')).toBeVisible();
  expect(await curtains(page)).toBe('');
  expect(problems).toEqual([]);
});

test('a Ctrl/Cmd-click, a link within the page and a download are not the stage door', async ({ page }) => {
  const problems = watch(page);
  await page.goto('/tickts');
  // Listens after the page's own handlers (window comes after document), records what they did, then stops the
  // browser from opening a tab so the test stays on this page.
  await page.evaluate(() => {
    window.addEventListener('click', (e) => {
      sessionStorage.setItem('prevented', String(e.defaultPrevented));
      e.preventDefault();
    });
  });
  const prevented = () => page.evaluate(() => sessionStorage.getItem('prevented'));
  await page.getByRole('link', { name: 'Go to Tickets' }).click({ modifiers: ['ControlOrMeta'] });
  expect(await prevented()).toBe('false');
  await page.getByRole('link', { name: 'Go to Tickets' }).click({ modifiers: ['Shift'] });
  expect(await prevented()).toBe('false');
  // A plain click is the stage door: the handler takes it (and the test's listener holds the page still).
  await page.evaluate(() => {
    const a = Object.assign(document.createElement('a'), { href: '/cast', textContent: 'cast', download: 'cast.html' });
    const b = Object.assign(document.createElement('a'), { href: '#exits', textContent: 'to the exits' });
    a.id = 'test-download';
    b.id = 'test-hash';
    document.getElementById('why').append(a, ' ', b);
  });
  await page.locator('#test-download').click();
  expect(await prevented()).toBe('false');
  await page.locator('#test-hash').click();
  expect(await prevented()).toBe('false');
  await expect(page.locator('.door-curtain')).toHaveCount(0);
  await expect(page).toHaveURL(/\/tickts(#exits)?$/);
  // The control: a plain click is the stage door, taken by the handler, and the curtain still gets the visitor there.
  await page.getByRole('link', { name: 'Go to Tickets' }).click();
  expect(await prevented()).toBe('true');
  await expect(page).toHaveURL(/\/tickets$/, { timeout: 15_000 });
  expect(problems).toEqual([]);
});

test('Back after the curtain: the 404 is uncovered, whether reloaded or restored from the back/forward cache', async ({ page }) => {
  const problems = watch(page);
  await page.goto('/tickts');
  await page.getByRole('link', { name: 'Go to Tickets' }).click();
  await expect(page).toHaveURL(/\/tickets$/, { timeout: 15_000 });
  await expect(page.locator('.door-curtain')).toHaveCount(0);
  await page.goBack();
  await expect(page).toHaveURL(/\/tickts$/);
  await expect(page.locator('.door-curtain')).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Go to Tickets' })).toBeVisible();
  // The restored-from-cache case, played directly: a pageshow with persisted lifts a fallen curtain at once.
  await page.evaluate(() => {
    window.addEventListener('click', () => setTimeout(() => window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })), 60), { once: true });
  });
  await page.getByRole('link', { name: 'Go to Tickets' }).click();
  await expect(page.locator('.door-curtain')).toHaveCount(0);
  await page.waitForTimeout(700);
  await expect(page).toHaveURL(/\/tickts$/); // lifted for good: the page stays where the visitor came back to
  expect(problems).toEqual([]);
});

test('"Also close" says why: Tickets is one letter off for /shoe, the notes are another name for "blog"', async ({ page }) => {
  const problems = watch(page);
  await page.goto('/shoe');
  const also = page.locator('#also');
  await expect(also).toHaveText('Also close: Tickets (“shop”, one letter off)');
  await expect(also.getByRole('link', { name: 'Tickets' })).toHaveAttribute('href', '/tickets');
  await page.getByRole('button', { name: 'BM' }).click();
  await expect(also).toHaveText('Mungkin juga: Tiket (“shop”, beza satu huruf)');
  await page.getByRole('button', { name: 'EN' }).click();
  await page.goto('/team-blog');
  await expect(page.getByRole('link', { name: 'Go to Cast & crew' })).toBeVisible();
  await expect(page.locator('#also')).toHaveText('Also close: Director\'s notes (“blog”, another name for it)');
  await page.goto('/cst');
  await expect(page.getByRole('link', { name: 'Go to Cast & crew' })).toBeVisible();
  await expect(page.locator('#also')).toHaveText('Also close: Tickets (“cost”, one letter off)');
  expect(problems).toEqual([]);
});

test('after the show, the script\'s EXIT and the EXIT sign leave through the stage door too', async ({ page }) => {
  test.setTimeout(60_000);
  const problems = watch(page);
  await noteCurtains(page);
  await page.goto('/our-pricing-plans');
  await knockThrice(page);
  const exit = page.locator('#script .line--exit a');
  await expect(exit).toHaveAttribute('href', '/tickets', { timeout: 20_000 });
  await exit.click();
  await expect(page).toHaveURL(/\/tickets$/, { timeout: 15_000 });
  await expect(page.locator('.arrival')).toContainText('from /our-pricing-plans');
  await expect(page.locator('.door-curtain')).toHaveCount(0);
  await expect.poll(() => curtains(page)).toBe('fall rise '); // risen before the visitor moves on
  await page.goto('/shoe');
  await knockThrice(page);
  await page.locator('#exit-sign').click();
  await expect(page).toHaveURL(/\/shows$/, { timeout: 15_000 });
  await expect(page.locator('.arrival')).toContainText('from /shoe');
  await expect.poll(() => curtains(page)).toBe('fall rise fall rise ');
  expect(problems).toEqual([]);
});

test('phone: with the reasons in the strip, the knock is still on the first screen', async ({ page }) => {
  const problems = watch(page);
  await page.setViewportSize({ width: 390, height: 664 });
  for (const path of ['/tickts', '/shoe', '/team-blog']) {
    await page.goto(path);
    await expect(page.locator('#why')).not.toHaveText(/doesn't match any page/);
    // A first visit each time (the knock is only there before the first show), measured, then forgotten again.
    await expect(page.locator('#knock')).toBeVisible();
    const bottom = await page.locator('#knock').evaluate((el) => el.getBoundingClientRect().bottom);
    expect(bottom, path).toBeGreaterThan(0);
    expect(bottom, path).toBeLessThanOrEqual(664);
    await page.evaluate(() => localStorage.clear());
  }
  expect(problems).toEqual([]);
});

test('Tickets after arriving through the stage door: no accessibility violations', async ({ page }) => {
  const problems = watch(page);
  await page.goto('/tickts');
  await page.getByRole('link', { name: 'Go to Tickets' }).click();
  await expect(page.locator('.arrival')).toBeVisible();
  await expect(page.locator('.door-curtain')).toHaveCount(0);
  const result = await new AxeBuilder({ page }).analyze();
  expect(result.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
  expect(problems).toEqual([]);
});

// The whisper hangs from the curtain seam, so only the stage's left half is free for it. A long word that can't break
// ("/supercalifragilistic…?") made it wider than that, and the stage cut off the first letter of every line.
test('phone: a long address in the whisper wraps inside the stage, with no letter cut off', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/supercalifragilisticexpialidocious'); // a first visit: the whisper only comes before the first show
  const psst = page.locator('#psst');
  await expect(psst).toBeVisible({ timeout: 6_000 });
  await page.waitForTimeout(700); // its entrance, a short slide from the seam, is over
  const [bubble, stage] = [await psst.boundingBox(), await page.locator('#stage').boundingBox()];
  expect(bubble.x).toBeGreaterThanOrEqual(stage.x);
});
