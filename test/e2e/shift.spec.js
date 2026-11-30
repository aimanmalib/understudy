// The page holds still while its script catches up. On a phone with a slow connection the strip is painted before the
// script runs; the script then writes the diagnosis (a line longer for a longer address), the closest page and Back.
// Nothing under the strip may move for that. Chromium only: it is the browser that reports layout shifts to the page
// (the Layout Instability API). Lighthouse's phone is 412×823; an iPhone 13's first screen is 390×664.
import { test, expect } from '@playwright/test';
import { watch } from './helpers.js';

test('phone: the script writing the diagnosis after the first paint moves nothing, even for a long address', async ({ browser, browserName }) => {
  test.skip(browserName !== 'chromium', 'only Chromium reports layout shifts to the page');
  for (const viewport of [{ width: 412, height: 823 }, { width: 390, height: 664 }]) {
    const context = await browser.newContext({ viewport, deviceScaleFactor: 1.75, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    const problems = watch(page);
    // The script is held back until the page without it has been painted, as on a throttled phone.
    await page.route(/\/assets\/app\.[^/]+\.js$/, async (route) => {
      await new Promise((go) => setTimeout(go, 700));
      await route.continue();
    });
    await page.addInitScript(() => {
      window.shifts = [];
      new PerformanceObserver((list) => {
        for (const e of list.getEntries()) if (!e.hadRecentInput) window.shifts.push(e.value);
      }).observe({ type: 'layout-shift', buffered: true });
    });
    for (const path of ['/tickts-lh-1796023426', '/tickts', '/team-blog']) {
      await page.goto(path);
      await expect(page.locator('#why')).not.toHaveText(/doesn't match any page/);
      await expect(page.locator('#exit-best')).toBeVisible();
      await page.waitForTimeout(400); // shifts are reported after the frame that made them
      const shift = await page.evaluate(() => window.shifts.reduce((sum, v) => sum + v, 0));
      expect(shift, `${path} at ${viewport.width}x${viewport.height}`).toBeLessThan(0.05);
    }
    expect(problems).toEqual([]);
    await context.close();
  }
});
