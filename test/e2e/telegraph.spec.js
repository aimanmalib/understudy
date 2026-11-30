// Two plays after the show: the telegraph key (tap a page in Morse; the ghost light answers and the stage door opens)
// and Line! (prompt the understudy with the address of the way out). Keyboard, typing, hints, reduced motion, axe.
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { watch, knockThrice } from './helpers.js';

const said = (page, play) => page.locator(`#play-${play} .tp-said`);

// Hold Space on the key: a dash is held 300 ms or more, a dot is a short press; letters end after 700 ms of quiet.
async function tap(page, word) {
  const codes = { C: '-.-.', A: '.-', S: '...', T: '-' };
  await page.locator('#tg-key').focus();
  for (const [i, letter] of [...word].entries()) {
    if (i) await page.waitForTimeout(1000);
    for (const [j, sym] of [...codes[letter]].entries()) {
      if (j) await page.waitForTimeout(110);
      await page.keyboard.down(' ');
      await page.waitForTimeout(sym === '-' ? 450 : 60);
      await page.keyboard.up(' ');
    }
  }
}

test('after the show, both plays wait in the wings', async ({ page }) => {
  const problems = watch(page);
  await page.goto('/tickts');
  await expect(page.locator('#play-telegraph')).toBeHidden();
  await knockThrice(page);
  await expect(page.getByRole('heading', { name: 'The telegraph key' })).toBeVisible();
  await expect(page.locator('#play-telegraph').getByRole('button', { name: 'Morse key' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Line!' })).toBeVisible();
  await expect(page.locator('#play-prompter').getByRole('button', { name: 'Prompt the understudy' })).toBeVisible();
  const key = await page.locator('#tg-key').boundingBox();
  expect(key.height).toBeGreaterThanOrEqual(44);
  // In Malay too, without a reload.
  await page.locator('.lang[data-lang="ms"]').click();
  await expect(page.getByRole('heading', { name: 'Kunci telegraf' })).toBeVisible();
  await expect(page.locator('#play-prompter').getByRole('button', { name: 'Bisikkan dialognya' })).toBeVisible();
  expect(problems).toEqual([]);
});

test('telegraph: tap CAST on the key with the keyboard, and the stage door to Cast opens', async ({ page }) => {
  test.setTimeout(60_000);
  const problems = watch(page);
  await page.goto('/tickts');
  await knockThrice(page);
  await tap(page, 'CAST');
  await expect(page.locator('#play-telegraph .tg-letter')).toHaveText(['C', 'A', 'S', 'T']);
  await expect(said(page, 'telegraph')).toContainText('CAST. The ghost light taps it back: -.-. .- ... -', { timeout: 5_000 });
  const door = page.getByRole('link', { name: 'The stage door to Cast & crew is open →' });
  await expect(door).toHaveAttribute('href', '/cast');
  // The light answers in Morse (the class the signal uses), and the script keeps the moment.
  await expect(page.locator('#ghostlight')).toHaveClass(/is-signal-off/);
  await expect(page.locator('#script')).toContainText('Someone taps C-A-S-T');
  // A word that is no page, held down with the pointer this time: two blinks and a gentle line, with the real doors.
  await page.locator('#tg-key').hover(); // scrolls it clear of the script that follows the new line, and the pinned stage
  await page.mouse.down();
  await expect(page.locator('#tg-key')).toHaveClass(/is-down/);
  await page.waitForTimeout(450);
  await page.mouse.up();
  await expect(page.locator('#play-telegraph .tg-letter')).toHaveText(['T']);
  // (#announcer is shared with the script and the other plays, so a later beat may already have replaced 'T' there.)
  await expect(said(page, 'telegraph')).toContainText('T: no such page here', { timeout: 5_000 });
  await expect(said(page, 'telegraph')).toContainText('SHOWS, TICKETS, CAST, NOTES, SEARCH, or HOME');
  await door.waitFor({ state: 'detached' });
  expect(problems).toEqual([]);
});

test('telegraph: type the letters instead, and SOS asks for the way out once more', async ({ page }) => {
  const problems = watch(page);
  await page.goto('/tickts');
  await knockThrice(page);
  const field = page.getByLabel('Or type the letters');
  await field.fill('notes');
  await field.press('Enter');
  await expect(page.locator('#play-telegraph .tg-letter')).toHaveText(['N', 'O', 'T', 'E', 'S']);
  await expect(page.getByRole('link', { name: 'The stage door to Director\'s notes is open →' })).toHaveAttribute('href', '/notes');
  // Typing in the field is not the page's typed secrets: "boo" there does nothing to the understudy.
  await field.fill('');
  await field.pressSequentially('boo');
  await expect(page.locator('#script')).not.toContainText('says “boo”');
  await field.fill('S O S');
  await page.locator('#play-telegraph').getByRole('button', { name: 'Send' }).click();
  await expect(page.locator('#script')).toContainText('Someone taps out S-O-S');
  await expect(said(page, 'telegraph')).toContainText('S-O-S. The ghost light answers with the way out');
  await expect(page.getByRole('link', { name: 'The stage door to Tickets is open →' })).toHaveAttribute('href', '/tickets');
  await expect(page.locator('#stage')).toHaveClass(/is-signalling/);
  expect(problems).toEqual([]);
});

test('Line!: prompt the understudy with the way out; a near miss counts', async ({ page }) => {
  const problems = watch(page);
  await page.goto('/tickts');
  await knockThrice(page);
  await page.locator('#play-prompter').getByRole('button', { name: 'Prompt the understudy' }).click();
  await expect(page.locator('#script')).toContainText('The way out is… is… Line?');
  await expect(page.locator('.pc-line')).toContainText('The way out is /_______');
  const field = page.getByLabel('The address of the way out');
  await expect(field).toBeFocused();
  await field.fill('/TICKETS/');
  await page.locator('#play-prompter').getByRole('button', { name: 'Prompt', exact: true }).click();
  await expect(said(page, 'prompter')).toContainText('Word-perfect. “The way out is /tickets.”');
  const exit = page.getByRole('link', { name: 'Take the way out: Tickets →' });
  await expect(exit).toHaveAttribute('href', '/tickets');
  await expect(exit).toBeFocused();
  await expect(page.locator('.pc-line')).toContainText('The way out is /tickets');
  await expect(page.locator('#script')).toContainText('The way out is /tickets. I knew that.');

  // Another night: one letter off is close enough.
  await page.goto('/cats');
  await knockThrice(page);
  await page.locator('#play-prompter').getByRole('button', { name: 'Prompt the understudy' }).click();
  await page.getByLabel('The address of the way out').fill('cst');
  await page.getByLabel('The address of the way out').press('Enter');
  await expect(said(page, 'prompter')).toContainText('Close enough: /cst for /cast.');
  await expect(page.getByRole('link', { name: 'Take the way out: Cast & crew →' })).toHaveAttribute('href', '/cast');
  expect(problems).toEqual([]);
});

test('Line!: a wrong answer gets a hint, never a dead end, and Tell me gives the line', async ({ page }) => {
  const problems = watch(page);
  await page.goto('/tickts');
  await knockThrice(page);
  await page.locator('#play-prompter').getByRole('button', { name: 'Prompt the understudy' }).click();
  const field = page.getByLabel('The address of the way out');
  await field.fill('lobby');
  await field.press('Enter');
  await expect(said(page, 'prompter')).toHaveText('Not that one. It\'s one of: /shows, /tickets, /cast, /notes, /search, or / (Home).');
  await field.fill('/shows');
  await field.press('Enter');
  await expect(said(page, 'prompter')).toContainText('/shows is a real door, but not tonight\'s way out.');
  await expect(said(page, 'prompter')).toContainText('It starts /t and has 7 letters.');
  await page.locator('#play-prompter').getByRole('button', { name: 'Tell me' }).click();
  await expect(said(page, 'prompter')).toContainText('The prompt corner reads it out: /tickets.');
  await expect(page.getByRole('link', { name: 'Take the way out: Tickets →' })).toHaveAttribute('href', '/tickets');
  await expect(page.locator('#script')).toContainText('(From the prompt corner, the line comes back in a whisper.)');
  // The ways out on the strip were never in the way.
  await expect(page.locator('#exit-best')).toHaveAttribute('href', '/tickets');
  expect(problems).toEqual([]);
});

test('reduced motion: the light answers in print, without a flicker', async ({ page }) => {
  const problems = watch(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/tickts');
  await knockThrice(page);
  await expect(page.locator('#morse .morse__letter.on')).toHaveCount(7, { timeout: 10_000 });
  const field = page.getByLabel('Or type the letters');
  await field.fill('cast');
  await field.press('Enter');
  await expect(said(page, 'telegraph')).toContainText('CAST. The ghost light taps it back: -.-. .- ... -');
  for (let i = 0; i < 6; i += 1) {
    await expect(page.locator('#ghostlight')).not.toHaveClass(/is-signal-off/);
    await page.waitForTimeout(150);
  }
  await expect(page.locator('#stage')).not.toHaveClass(/is-signalling/);
  expect(problems).toEqual([]);
});

test('Pause motion pressed while the light is answering: it stops flickering at once', async ({ page }) => {
  const problems = watch(page);
  await page.goto('/tickts');
  await knockThrice(page);
  const field = page.getByLabel('Or type the letters');
  await field.fill('tickets'); // a long answer: about twelve seconds of Morse
  await field.press('Enter');
  await expect(page.locator('#stage')).toHaveClass(/is-signalling/);
  await page.waitForTimeout(1200);
  await page.locator('#motion').click();
  await expect(page.locator('html')).toHaveClass(/is-still/);
  await page.waitForTimeout(800); // the step already under way may finish
  const flickers = await page.locator('#ghostlight').evaluate(async (light) => {
    let n = 0;
    const watcher = new MutationObserver(() => { n += 1; });
    watcher.observe(light, { attributes: true, attributeFilter: ['class'] });
    await new Promise((done) => { setTimeout(done, 2500); });
    watcher.disconnect();
    return n;
  });
  expect(flickers).toBe(0);
  await expect(page.locator('#ghostlight')).not.toHaveClass(/is-signal-off/);
  await expect(said(page, 'telegraph')).toContainText('TICKETS. The ghost light taps it back');
  expect(problems).toEqual([]);
});

test('Escape in a play\'s text box leaves the show on; Escape anywhere else still pulls the costume off', async ({ page }) => {
  const problems = watch(page);
  await page.goto('/tickts');
  await knockThrice(page);
  await page.locator('#play-prompter').getByRole('button', { name: 'Prompt the understudy' }).click();
  const way = page.getByLabel('The address of the way out');
  await way.fill('tick');
  await way.press('Escape');
  await page.getByLabel('Or type the letters').press('Escape');
  await expect(page.locator('#stage')).not.toHaveClass(/is-pulled/);
  await page.locator('#tg-key').focus(); // a button, not a text box
  await page.keyboard.press('Escape');
  await expect(page.locator('#stage')).toHaveClass(/is-pulled/);
  expect(problems).toEqual([]);
});

test('both plays pass axe, opened and answered', async ({ page }) => {
  const problems = watch(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/tickts');
  await knockThrice(page);
  await page.locator('.tg-crib summary').click();
  await page.getByLabel('Or type the letters').fill('home');
  await page.getByLabel('Or type the letters').press('Enter');
  await page.locator('#play-prompter').getByRole('button', { name: 'Prompt the understudy' }).click();
  await page.getByLabel('The address of the way out').fill('nowhere');
  await page.getByLabel('The address of the way out').press('Enter');
  await expect(said(page, 'prompter')).toContainText('Not that one.');
  const result = await new AxeBuilder({ page }).include('#plays').analyze();
  expect(result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' ')}`)).toEqual([]);
  const whole = await new AxeBuilder({ page }).analyze();
  expect(whole.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
  expect(problems).toEqual([]);
});
