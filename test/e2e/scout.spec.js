// Small things a judge notices, found by reading the other entries on the last morning: an address typed in the
// site's other languages, what view-source shows, and a list of the keys.
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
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

test('keys: "?" lists them, K, P and C press the page\'s own buttons, Escape stays with the list, and the letters can be turned off', async ({ page }) => {
  test.setTimeout(90_000); // axe on the open list takes WebKit several seconds
  const problems = watch(page);
  await page.goto('/tickts');
  await expect(page.locator('#knock')).toHaveAttribute('aria-keyshortcuts', 'K');
  await expect(page.locator('#exit-best')).toHaveAttribute('aria-keyshortcuts', 'G');
  await expect(page.locator('#pull')).toHaveAttribute('aria-keyshortcuts', 'Escape');

  // Typing in a box presses nothing.
  await page.evaluate(() => document.body.prepend(Object.assign(document.createElement('input'), { id: 'probe' })));
  await page.locator('#probe').focus();
  await page.keyboard.type('kpc?');
  await expect(page.locator('#stage')).not.toHaveClass(/is-open/);
  await expect(page.locator('#keys')).toBeHidden();
  await page.evaluate(() => document.activeElement.blur());

  await page.keyboard.press('k');
  await expect(page.locator('#stage')).toHaveClass(/is-open/);
  await page.keyboard.press('p');
  await expect(page.locator('#motion')).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('c');
  await expect(page.locator('#commentary')).toHaveAttribute('aria-pressed', 'true');

  await page.keyboard.press('?');
  const list = page.getByRole('dialog', { name: 'Keys' });
  await expect(list).toBeVisible();
  await expect(list).toContainText('Knock three times: the show begins');
  await expect(page.locator('.keys__close')).toBeFocused();
  const axe = await new AxeBuilder({ page }).include('#keys').analyze();
  expect(axe.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
  // Escape closes the list and leaves the costume on; once the list is shut, Escape is the show's again.
  await page.keyboard.press('Escape');
  await expect(list).toBeHidden();
  await expect(page.locator('#stage')).not.toHaveClass(/is-pulled/);
  await page.keyboard.press('Escape');
  await expect(page.locator('#stage')).toHaveClass(/is-pulled/);

  // The letters off, from the list: no shortcut announced, P does nothing, and it is remembered.
  await page.locator('#keys-open').click();
  await page.locator('#keys-letters').uncheck();
  await page.locator('.keys__close').click();
  await expect(page.locator('#keys-open')).toBeFocused();
  await expect(page.locator('#commentary')).not.toHaveAttribute('aria-keyshortcuts', /./);
  await page.evaluate(() => document.activeElement.blur());
  await page.keyboard.press('p');
  await expect(page.locator('#motion')).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await expect(page.locator('#keys-open')).toBeVisible();
  await page.keyboard.press('?');
  await expect(list).toBeHidden();
  await expect(page.locator('#keys-letters')).not.toBeChecked();
  expect(problems).toEqual([]);
});

test('keys: the list follows the language, from the button in the footer', async ({ page }) => {
  await page.goto('/tickts');
  await page.locator('.lang[data-lang="hi"]').click();
  await expect(page.locator('#keys-open')).toContainText('इस पेज की कुंजियाँ');
  await page.locator('#keys-open').click();
  await expect(page.getByRole('dialog', { name: 'कुंजियाँ' })).toContainText('तीन बार दस्तक');
  await page.locator('.keys__close').click();
  await expect(page.locator('#keys')).toBeHidden();
  await expect(page.locator('#keys-open')).toBeFocused();
});

test('keys: G takes the way out, through the stage door', async ({ page }) => {
  await page.goto('/tickts');
  await expect(page.locator('#exit-best')).toHaveAttribute('aria-keyshortcuts', 'G');
  await page.keyboard.press('g');
  await page.waitForURL('**/tickets');
});

test('accents, full-width letters and invisible characters: read through, and named', async ({ page }) => {
  const problems = watch(page);
  await page.goto('/tíckets');
  await expect(page.locator('#why')).toContainText('“tíckets” in plain letters is “tickets”');
  await expect(page.locator('#exit-best')).toHaveAttribute('href', '/tickets');
  // A zero-width space copied out of a chat, after a real page's name: still a 404, and the strip says why.
  const res = await page.goto('/tickets%E2%80%8B');
  expect(res.status()).toBe(404);
  await expect(page.locator('#why')).toContainText("There's an invisible character in this address");
  await expect(page.locator('#exit-best')).toHaveAttribute('href', '/tickets');
  // A right-to-left override can't make the address on screen, or in the tab, read backwards.
  await page.goto('/%E2%80%AEstekcit');
  await expect(page.locator('#asked-path')).toHaveText('/stekcit');
  expect(await page.title()).not.toContain('‮');
  expect(problems).toEqual([]);
});
