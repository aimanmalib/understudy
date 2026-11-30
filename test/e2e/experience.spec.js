// The visit itself: the way out first, the show, keyboard, reduced motion, phone layout, no console errors,
// nothing sent anywhere else, works without JavaScript, works offline.
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

function watch(page) {
  const problems = [];
  const documents = new Set();
  const origin = new URL(process.env.BASE_URL || `http://localhost:${process.env.PORT || 4041}`).origin;
  page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() !== 'error') return;
    // Browsers log the 404 status of the page itself; that is the point of the page, not a broken asset.
    // (WebKit may log it once the test has already moved on to the next address.)
    if (/status of 404/.test(m.text()) && (m.location().url === page.url() || documents.has(m.location().url))) return;
    problems.push(`console: ${m.text()} @ ${m.location().url}`);
  });
  page.on('request', (r) => {
    if (r.isNavigationRequest()) documents.add(r.url());
    if (!r.url().startsWith(origin) && !r.url().startsWith('data:')) problems.push(`third-party request: ${r.url()}`);
  });
  page.on('response', (r) => {
    if (r.status() >= 400 && r.url() !== page.url() && r.request().resourceType() !== 'document') problems.push(`broken asset ${r.status()}: ${r.url()}`);
  });
  return problems;
}

async function knockThrice(page) {
  // Only the first visit of the night starts behind a closed curtain; one press plays all three knocks.
  const knock = page.locator('#knock');
  if (await knock.isVisible()) await knock.click();
  await expect(page.locator('#stage')).toHaveClass(/is-open/);
}

test('first screen: what went wrong, and the way out', async ({ page }) => {
  const problems = watch(page);
  await page.goto('/tickts');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText("This page isn't here.");
  await expect(page.locator('#why')).toContainText('one “e” short of “tickets”');
  const best = page.getByRole('link', { name: 'Go to Tickets' });
  await expect(best).toBeVisible();
  await expect(best).toBeInViewport();
  await expect(page.getByRole('link', { name: /Home/ }).first()).toBeInViewport();
  await expect(page.getByRole('link', { name: /Search/ }).first()).toBeInViewport();
  await best.click();
  await expect(page).toHaveURL(/\/tickets$/);
  expect(problems).toEqual([]);
});

test('a typo that could be two pages: the strip offers both, and search reads typos too', async ({ page }) => {
  const problems = watch(page);
  await page.goto('/tickts');
  await expect(page.locator('#why')).toContainText('tickets');
  await expect(page.locator('#also')).toBeHidden();
  await page.goto('/shoe');
  await expect(page.getByRole('link', { name: 'Go to Shows' })).toBeInViewport();
  const also = page.locator('#also');
  await expect(also).toContainText('Also close:');
  await expect(also.getByRole('link', { name: 'Tickets' })).toHaveAttribute('href', '/tickets');
  await expect(also).toBeInViewport();
  await page.getByRole('button', { name: 'BM' }).click();
  await expect(also).toContainText('Mungkin juga:');
  await page.getByRole('button', { name: 'EN' }).click();
  const result = await new AxeBuilder({ page }).include('#strip').analyze();
  expect(result.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
  await page.goto('/cheap-tikets');
  await expect(page.locator('#why')).toContainText('“tikets” looks like “tickets”');
  await expect(page.getByRole('link', { name: 'Go to Tickets' })).toBeInViewport();
  await page.goto('/search?q=tickts');
  await expect(page.locator('#results-title')).toHaveText('No page is called “tickts”. The closest:');
  await expect(page.locator('#results li:visible')).toHaveCount(1);
  await expect(page.locator('#results li:visible a').first()).toHaveAttribute('href', '/tickets');
  expect(problems).toEqual([]);
});

test('the show: three knocks, the curtain, the costume, the exit, pulling the costume off', async ({ page }) => {
  const problems = watch(page);
  await page.goto('/our-pricing-plans');
  await knockThrice(page);
  await expect(page.locator('#script')).toContainText('THE UNDERSTUDY', { timeout: 15_000 });
  await expect(page.locator('#script .line--exit a')).toHaveAttribute('href', '/tickets', { timeout: 15_000 });
  await expect(page.locator('#costume-art text').first()).toBeAttached();
  await expect(page.locator('#repertoire')).toContainText('of 35');
  await page.getByRole('button', { name: 'Pull the costume off' }).click();
  await expect(page.locator('#stage')).toHaveClass(/is-pulled/);
  await expect(page.locator('#script')).toContainText('there was never a page');
  expect(problems).toEqual([]);
});

test('the lighting desk: house lights find the empty seats, the ghost light can go to zero', async ({ page }) => {
  await page.goto('/asdfgh');
  await knockThrice(page);
  await page.getByLabel('House lights').fill('80');
  await expect(page.locator('#script')).toContainText('Every seat in the auditorium is empty', { timeout: 15_000 });
  await page.getByLabel('Ghost light').fill('0');
  await expect(page.locator('#stage')).toHaveClass(/is-dark/);
  await page.getByLabel('Ghost light').fill('100');
  await expect(page.locator('#stage')).not.toHaveClass(/is-dark/);
});

test('keyboard only: the way out is the first thing, the show works with Enter and Escape', async ({ page, browserName }) => {
  test.skip(browserName === 'webkit', 'WebKit on iOS has no Tab navigation');
  await page.goto('/serach');
  const names = [];
  for (let i = 0; i < 5; i += 1) {
    await page.keyboard.press('Tab');
    names.push(await page.evaluate(() => document.activeElement?.textContent?.trim()));
  }
  expect(names[0]).toMatch(/Skip the show/);
  expect(names.slice(1, 5).join(' | ')).toMatch(/Go to Search.*Home.*Back|Go to Search.*Home.*Search/);
  await page.locator('#knock').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#stage')).toHaveClass(/is-open/);
  // Focus moves to the next control instead of falling back to the page.
  await expect(page.locator('#pull')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('#stage')).toHaveClass(/is-pulled/);
});

test('reduced motion: nothing animates', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/asdfgh');
  await knockThrice(page);
  const running = await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length);
  expect(running).toBe(0);
  await expect(page.locator('#script .line--exit')).toBeVisible();
  await page.goto('/');
  await page.waitForTimeout(2200);
  const home = await page.evaluate(() => ({
    running: document.getAnimations().filter((a) => a.playState === 'running').length,
    alive: document.querySelector('.hero-stage').classList.contains('is-alive'),
  }));
  expect(home).toEqual({ running: 0, alive: false });
});

test('before the show, the understudy whispers the address through the curtain (decoration only)', async ({ page }) => {
  await page.goto('/tickts');
  const psst = page.locator('#psst');
  await expect(psst).toContainText('/tickts', { timeout: 6_000 });
  await expect(psst).toHaveAttribute('aria-hidden', 'true');
  await knockThrice(page);
  await expect(psst).toHaveCount(0);
});

test('the call board: notes from earlier visitors, and pinning one for the next', async ({ page }, testInfo) => {
  test.skip(Boolean(process.env.BASE_URL), 'pins a note; never on the live board, where visitors read them');
  await page.goto('/blog/my-first-post');
  await knockThrice(page);
  const board = page.locator('#callboard');
  await expect(board).toBeVisible({ timeout: 15_000 });
  await expect(page.locator('#callboard-notes li').first()).toBeVisible();
  // Step to a different word per engine, so the two runs never pin the very same note one after the other.
  for (let i = 0; i < (testInfo.project.name === 'chromium' ? 1 : 2); i += 1) await page.click('#cb-word');
  const draft = await page.locator('#cb-draft').innerText();
  await page.click('#cb-pin');
  await expect(page.locator('#callboard-status')).toContainText('Pinned');
  await expect(page.locator('#callboard-notes li').first()).toContainText(draft.slice(1));
  await expect(page.locator('#cb-pin')).toBeDisabled();
});

test('secrets for the curious: a code (type boo) and a click (the moon)', async ({ page }) => {
  await page.goto('/tickts');
  await knockThrice(page);
  await expect(page.locator('#script .line--exit')).toBeVisible({ timeout: 15_000 });
  await page.locator('body').press('b');
  await page.locator('body').press('o');
  await page.locator('body').press('o');
  await expect(page.locator('#script')).toContainText('boo');
  await page.locator('#moon-body').click({ force: true });
  await expect(page.locator('#script')).toContainText('It was cardboard too.');
});

test('short or sideways screens: the stage never covers the prompt book, and the knock is in reach', async ({ browser }) => {
  test.setTimeout(90_000); // two whole shows; WebKit on a busy build server takes 20-30 s for them
  for (const viewport of [{ width: 860, height: 650 }, { width: 750, height: 342 }]) {
    const context = await browser.newContext({ viewport });
    const page = await context.newPage();
    await page.goto('/tickts');
    // Before the show, a way to knock is on the first screen: the button, or the whisper (a tap on it knocks).
    await expect(page.locator('#psst')).toBeVisible({ timeout: 6_000 });
    const knockable = await page.evaluate(() => ['knock', 'psst'].some((id) => {
      const r = document.getElementById(id).getBoundingClientRect();
      return r.height > 0 && r.top >= 0 && r.bottom <= innerHeight;
    }));
    // A phone turned sideways is only 342px tall: there the knock is one short scroll away, never under the stage.
    if (viewport.height >= 600) expect(knockable, `${viewport.width}x${viewport.height}`).toBe(true);
    await page.locator('#psst').click();
    await expect(page.locator('#callboard')).toBeVisible({ timeout: 15_000 });
    await page.locator('#callboard').scrollIntoViewIfNeeded();
    const onTop = await page.evaluate(() => {
      const board = document.getElementById('callboard');
      const r = board.getBoundingClientRect();
      const x = r.left + r.width / 2;
      const y = Math.min(Math.max(r.top + 20, 0), innerHeight - 1);
      return board.contains(document.elementFromPoint(x, y));
    });
    expect(onTop, `${viewport.width}x${viewport.height}`).toBe(true);
    await context.close();
  }
});

test('home page: the stage comes alive after load, and the understudy blinks', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.hero-stage')).toHaveClass(/is-alive/, { timeout: 5_000 });
  const lid = page.locator('#hero-eyes ellipse').first();
  await expect.poll(async () => lid.getAttribute('ry'), { timeout: 9_000, intervals: [50] }).not.toBe('3.8');
});

test('accessibility: no axe violations on the 404 (three costumes) and every real page', async ({ page }) => {
  test.setTimeout(90_000);
  for (const p of ['/tickts', '/wp-admin', '/blog/my-first-post']) {
    await page.goto(p);
    await knockThrice(page);
    await expect(page.locator('#script .line--exit')).toBeVisible({ timeout: 15_000 });
    const result = await new AxeBuilder({ page }).analyze();
    expect(result.violations.map((v) => `${p} ${v.id}: ${v.nodes.length}`)).toEqual([]);
  }
  for (const p of ['/', '/shows', '/tickets', '/cast', '/notes', '/search?q=help']) {
    await page.goto(p);
    const result = await new AxeBuilder({ page }).analyze();
    expect(result.violations.map((v) => `${p} ${v.id}: ${v.nodes.length}`)).toEqual([]);
  }
});

test('phone and laptop: no sideways scrolling, touch targets at least 44px', async ({ page }) => {
  for (const p of ['/tickts', '/', '/shows', '/cast']) {
    await page.goto(p);
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(wide, p).toBeLessThanOrEqual(0);
  }
  // The brief's accessibility baseline checks 360px wide.
  const size = page.viewportSize();
  await page.setViewportSize({ width: 360, height: 740 });
  for (const p of ['/tickts', '/blog/my-first-post', '/', '/notes']) {
    await page.goto(p);
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(wide, `360px ${p}`).toBeLessThanOrEqual(0);
  }
  await page.setViewportSize(size);
  await page.goto('/tickts');
  const small = await page.$$eval('.exits a, .exits button, .tools button, .book button, .exit-sign', (els) =>
    els.filter((e) => e.offsetParent !== null).map((e) => [e.textContent.trim(), e.getBoundingClientRect().height]).filter(([, h]) => h < 44));
  expect(small).toEqual([]);
});

test('languages: Malay and Hindi switch the honest strip and the script', async ({ page }) => {
  await page.goto('/tickts');
  await page.getByRole('button', { name: 'BM' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Halaman ini tiada di sini.');
  await expect(page.locator('#why')).toContainText('Satu huruf hilang');
  await expect(page.locator('html')).toHaveAttribute('lang', 'ms');
  await page.getByRole('button', { name: 'हिंदी' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('यह पेज यहाँ नहीं है।');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'hi');
  await page.getByRole('button', { name: 'EN' }).click();
});

test('returning visitors: second visit opens at once, fifth visit is a curtain call', async ({ page }) => {
  for (let i = 1; i <= 5; i += 1) await page.goto(`/lost-number-${i}`);
  await expect(page.locator('#stage')).toHaveClass(/is-open/);
  await expect(page.locator('#curtain-call')).toBeVisible();
  await expect(page.locator('#curtain-call-list li')).toHaveCount(5);
  await page.getByRole('button', { name: 'Forget me' }).click();
  await expect(page.locator('#forget-done')).toContainText('Forgotten');
});

test('secret roles', async ({ page }) => {
  await page.goto('/hamlet');
  await knockThrice(page);
  await expect(page.locator('#script')).toContainText('Alas, poor URL', { timeout: 15_000 });
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('the strip still explains and offers the way out', async ({ page }) => {
    const res = await page.goto('/tickts');
    expect(res.status()).toBe(404);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText("This page isn't here.");
    await expect(page.locator('#why')).toContainText("doesn't match any page");
    await expect(page.getByRole('link', { name: /Home/ }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: /Search/ }).first()).toBeVisible();
  });
});

test('offline after one visit: a missing page still gets the theatre', async ({ page, context, browserName }) => {
  test.skip(browserName === 'webkit', 'Playwright WebKit offline + service worker is not reliable');
  await page.goto('/');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await context.setOffline(true);
  const res = await page.goto('/never-seen-before');
  expect(res.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText("This page isn't here.");
  await expect(page.locator('#why')).toContainText("You're offline");
  const real = await page.goto('/cast');
  expect(real.status()).toBe(200);
  await context.setOffline(false);
});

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
