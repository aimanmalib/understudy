// Small things a judge notices, found by reading the other entries on the last morning: an address typed in the
// site's other languages, what view-source shows, and a list of the keys.
import { test, expect } from '@playwright/test';
import { watch } from './helpers.js';

test('an address in Malay or Hindi: the strip names the language and leads to the page it means', async ({ page }) => {
  const problems = watch(page);
  // "Cari" is what the Malay menu calls Search; it used to read as one letter off "cart".
  const malay = await page.goto('/cari');
  expect(malay.status()).toBe(404);
  await expect(page.locator('#why')).toContainText('“cari” is Malay, and page names here are in English');
  await expect(page.locator('#exit-best')).toBeVisible();
  await expect(page.locator('#exit-best')).toHaveAttribute('href', '/search');

  // Devanagari: the Hindi menu's word for Tickets, sent percent-encoded, read back as the word.
  const hindi = await page.goto('/टिकट');
  expect(hindi.status()).toBe(404);
  await expect(page.locator('#asked-path')).toHaveText('/टिकट');
  await expect(page.locator('#why')).toContainText('“टिकट” is Hindi');
  await expect(page.locator('#exit-best')).toHaveAttribute('href', '/tickets');
  await page.locator('.lang[data-lang="hi"]').click();
  await expect(page.locator('#why')).toContainText('“टिकट” हिंदी का शब्द है');
  await page.locator('.lang[data-lang="ms"]').click();
  await expect(page.locator('#why')).toContainText('“टिकट” ialah bahasa Hindi');

  // A word in no language the site knows still gets the plain answer.
  await page.goto('/नमस्ते');
  await expect(page.locator('#why')).toContainText('“नमस्ते”');
  await expect(page.locator('#exit-best')).toBeHidden();
  expect(problems).toEqual([]);
});

test('view source: a note from backstage for whoever reads it, and the page stays in standards mode', async ({ page, request }) => {
  const res = await request.get('/tickts');
  expect(res.status()).toBe(404);
  const html = await res.text();
  expect(html.startsWith('<!doctype html>\n<!--')).toBe(true);
  const note = html.slice(html.indexOf('<!--') + 4, html.indexOf('-->'));
  for (const bit of ['( ON AIR )', 'YOUR  PAGE', 'understudy.help()', 'X-Understudy', 'ghost light']) expect(note).toContain(bit);
  expect(note).not.toContain('--');
  // A comment after the doctype doesn't tip the page into quirks mode; it is the first node after it (8, a comment).
  await page.goto('/tickts');
  expect(await page.evaluate(() => [document.compatMode, document.childNodes[1].nodeType])).toEqual(['CSS1Compat', 8]);
  // The real pages don't carry it: it is the 404's.
  expect(await (await request.get('/')).text()).not.toContain('( ON AIR )');
});
