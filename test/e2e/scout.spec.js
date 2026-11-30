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
