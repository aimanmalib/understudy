// Find the understudy (src/hunt.js): after the show the house goes dark, the understudy hides somewhere on the stage,
// and the visitor looks for it with a follow-spot, by keyboard, pointer or finger. Where it hides is chosen at random,
// so the tests read the hiding place off the picture.
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { watch, knockThrice } from './helpers.js';

const STEP = 40; // one arrow key press moves the spot this far, in stage units; it starts in the middle (480, 300)

// A whole show plus a round or two: WebKit on a phone, two workers at once, can take more than the default.
test.describe.configure({ timeout: 60_000 });

async function begin(page, { keyboard = false } = {}) {
  await page.goto('/tickts');
  await knockThrice(page);
  // Everything said to screen readers (the show's own lines share the live region, so keep a log of it).
  await page.evaluate(() => {
    globalThis.said = [];
    const live = document.getElementById('announcer');
    new MutationObserver(() => globalThis.said.push(live.textContent)).observe(live, { childList: true, characterData: true, subtree: true });
  });
  const start = page.getByRole('button', { name: 'Find the understudy' });
  await expect(start).toBeVisible();
  if (keyboard) {
    await start.focus();
    await page.keyboard.press('Enter');
  } else {
    await start.click();
  }
  await expect(page.locator('#stage')).toHaveClass(/is-hunting/);
}

// Buttons in the prompt book are pressed from the keyboard once a round is on: on a phone the pinned stage can cover
// them while the page scrolls, and a pointer resting on the stage moves the follow-spot (that is the game).
async function press(page, name) {
  await page.getByRole('button', { name }).focus();
  await page.keyboard.press('Enter');
}

// The face of the hidden understudy, in stage units (the stage's SVG is 960 × 640), and where that is on the screen.
async function face(page) {
  return page.evaluate(() => {
    const svg = document.querySelector('#stage svg');
    const m = document.querySelector('.hunt-hider').transform.baseVal.consolidate().matrix;
    const at = (x, y) => new DOMPoint(x, y).matrixTransform(svg.getScreenCTM());
    const x = m.e;
    const y = m.f - 15 * m.a;
    // A little below the middle of the face: behind the EXIT sign, the face is just under the sign (its link).
    const p = at(x, y + 10);
    return { x, y, client: { x: p.x, y: p.y } };
  });
}

// What the play touches: the actor's place, the lights, its own classes and drawings (the show's own classes come and
// go on their own timetable, so they are left out).
const stageState = (page) => page.evaluate(() => ({
  actor: document.getElementById('actor').getAttribute('transform'),
  faders: ['fader-house', 'fader-spot', 'fader-ghost'].map((id) => document.getElementById(id).value),
  classes: [...document.getElementById('stage').classList].filter((c) => /hunt/.test(c)),
  drawn: document.querySelectorAll('#stage .hunt-layer, #stage .hunt-hider').length,
}));

test('the play is offered once the show is on, not before', async ({ page }) => {
  const problems = watch(page);
  await page.goto('/tickts');
  await expect(page.getByRole('button', { name: 'Find the understudy' })).toBeHidden();
  await knockThrice(page);
  await expect(page.getByRole('button', { name: 'Find the understudy' })).toBeVisible();
  await expect(page.locator('#play-hunt')).toContainText('understudies hide');
  expect(problems).toEqual([]);
});

test('keyboard only: the arrow keys move the follow-spot, the hints get warmer, Enter finds it', async ({ page }) => {
  const problems = watch(page);
  await begin(page, { keyboard: true });
  const spot = page.getByRole('application', { name: 'Follow-spot' });
  await expect(spot).toBeFocused();
  expect(await spot.evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe('none');
  const hint = page.locator('.hunt__hint');
  await expect(hint).toHaveText(/^(Cold|Cool|Warmer)/);
  const said = () => page.evaluate(() => globalThis.said.join(' | '));
  await expect.poll(said).toContain('The house goes dark');
  for (const key of keysTo({ x: 480, y: 300 }, await face(page))) await page.keyboard.press(key);
  await expect(hint).toHaveText(/^Hot: something is breathing\./);
  await page.keyboard.press('Enter');
  await expect(page.locator('.hunt__result')).toHaveText(/^Found .+, in (?:1 second|(?:[02-9]|\d\d+) seconds)\. That is the time to beat\.$/);
  await expect(page.locator('.hunt__result')).toBeFocused();
  await expect.poll(said).toMatch(/Found .+, in (?:1 second|(?:[02-9]|\d\d+) seconds)\./);
  await expect(page.locator('#script')).toContainText('The understudy climbs back into its costume and bows');
  await expect(page.getByRole('button', { name: 'Play again' })).toBeVisible();
  await expect(page.locator('#stage .hunt-layer')).toHaveCount(0);
  await expect(page.locator('#stage')).not.toHaveClass(/is-hunting/);
  expect(problems).toEqual([]);
});

// Arrow keys from where the spot is (it starts in the middle, 480 × 300) to a point on the stage.
const keysTo = (from, to) => [
  ...Array(Math.abs(Math.round((to.x - from.x) / STEP))).fill(to.x > from.x ? 'ArrowRight' : 'ArrowLeft'),
  ...Array(Math.abs(Math.round((to.y - from.y) / STEP))).fill(to.y > from.y ? 'ArrowDown' : 'ArrowUp'),
];

// Where the chalk mark is, in stage units, and what it says.
const chalk = (page) => page.locator('#stage .hunt-chalk').first().evaluate((g) => {
  const m = g.transform.baseVal.consolidate().matrix;
  return { x: m.e, y: m.f, text: g.textContent };
});

test('the typo is the clue: the letter the address lost is chalked beside the hiding place, and said in words', async ({ page }) => {
  const problems = watch(page);
  await begin(page, { keyboard: true });
  await expect(page.locator('.hunt__clue')).toHaveText('Look for “e” chalked on the boards: the letter your address lost. The understudy hides near it.');
  const said = () => page.evaluate(() => globalThis.said.join(' | '));
  await expect.poll(said).toContain('Look for “e” chalked on the boards');
  // Two copies of the mark, plain in the light and faint over the dark, beside the face and nearer it than any other place.
  await expect(page.locator('#stage .hunt-chalk')).toHaveCount(2);
  const mark = await chalk(page);
  const { x, y } = await face(page);
  expect(mark.text).toBe('e');
  expect(Math.hypot(mark.x - x, mark.y - y)).toBeLessThan(90);
  // With the light on the chalk, the words read it out.
  for (const key of keysTo({ x: 480, y: 300 }, mark)) await page.keyboard.press(key);
  await expect(page.locator('.hunt__hint')).toContainText('Chalk on the boards here: “e”.');
  // Gone with the round (holding the light there may have found it already).
  if (await page.getByRole('application', { name: 'Follow-spot' }).isVisible()) await page.keyboard.press('Escape');
  await expect(page.locator('.hunt__result')).toBeVisible();
  await expect(page.locator('#stage .hunt-chalk')).toHaveCount(0, { timeout: 5_000 });
  expect(problems).toEqual([]);
});

test('never unfair: misses make the chalk bigger, then glow tape shows it in the dark and says where', async ({ page }) => {
  const problems = watch(page);
  await begin(page, { keyboard: true });
  const hint = page.locator('.hunt__hint');
  const marks = page.locator('#stage .hunt-chalk');
  // The spot starts in the middle of the stage, far from every hiding place: Enter there is a miss.
  for (let i = 0; i < 3; i += 1) await page.keyboard.press('Enter');
  await expect(hint).toHaveText(/^Nothing there\. Someone has chalked it bigger\./);
  await expect(marks.first()).toHaveClass(/is-big/);
  for (let i = 0; i < 3; i += 1) await page.keyboard.press('Enter');
  await expect(marks.first()).toHaveClass(/is-glow/);
  await expect(hint).toContainText(/Glow tape marks a spot (behind|in|among|under) /);
  // The copy over the dark is glowing now, not faint.
  expect(await marks.last().evaluate((g) => Number(getComputedStyle(g).opacity))).toBeGreaterThan(0.5);
  expect(problems).toEqual([]);
});

test('from the second round it slips away once when the light comes close and moves on; the third breathes quieter', async ({ page }) => {
  const problems = watch(page);
  await begin(page, { keyboard: true });
  await page.keyboard.press('Escape'); // the first round, given up
  await expect(page.locator('#stage .hunt-hider')).toHaveCount(0); // its face leaves with the lights
  await press(page, 'Play again');
  await expect(page.locator('.hunt__clue')).toContainText('Second round: it knows the light now.');
  await expect(page.getByRole('application', { name: 'Follow-spot' })).toBeFocused();
  const first = await face(page);
  // Close to it but not on it (holding the light on it would find it), then three long steps away.
  for (const key of keysTo({ x: 480, y: 300 }, { x: first.x, y: first.y + (first.y < 320 ? 100 : -100) })) await page.keyboard.press(key);
  await expect(page.locator('.hunt__hint')).toHaveText(/^Hot/);
  for (let i = 0; i < 3; i += 1) await page.keyboard.press(first.x > 480 ? 'Shift+ArrowLeft' : 'Shift+ArrowRight');
  await expect(page.locator('.hunt__hint')).toHaveText(/^Something moved backstage\./);
  const said = () => page.evaluate(() => globalThis.said.join(' | '));
  await expect.poll(said).toContain('Something moved backstage.');
  const second = await face(page);
  expect([second.x, second.y]).not.toEqual([first.x, first.y]);
  // The chalk went with it.
  const mark = await chalk(page);
  expect(Math.hypot(mark.x - second.x, mark.y - second.y)).toBeLessThan(90);
  await page.keyboard.press('Escape');
  await expect(page.locator('#stage .hunt-hider')).toHaveCount(0);
  await press(page, 'Play again');
  await expect(page.locator('.hunt__clue')).toContainText('Round 3: it breathes more quietly now.');
  expect(problems).toEqual([]);
});

test('a best time per visitor: kept in this browser, shown with each find, still there on the next visit', async ({ page }) => {
  const problems = watch(page);
  await begin(page, { keyboard: true });
  const result = page.locator('.hunt__result');
  // Straight to the face and Enter (the light never comes close and moves on, so it stays put in the second round).
  const findIt = async () => {
    for (const key of keysTo({ x: 480, y: 300 }, await face(page))) await page.keyboard.press(key);
    await page.keyboard.press('Enter');
  };
  const kept = () => page.evaluate(() => {
    for (const key of Object.keys(localStorage)) {
      try {
        const v = JSON.parse(localStorage.getItem(key));
        if (v && 'huntBest' in v) return v.huntBest;
      } catch { /* not the theatre's memory */ }
    }
    return null;
  });
  await findIt();
  await expect(result).toHaveText(/^Found .+, in (?:1 second|(?:[02-9]|\d\d+) seconds)\. That is the time to beat\.$/);
  const first = await kept();
  expect(first).toBeGreaterThan(0);
  await expect(page.locator('#stage .hunt-hider')).toHaveCount(0);
  await press(page, 'Play again');
  await findIt();
  await expect(result).toHaveText(/^Found .+, in (?:1 second|(?:[02-9]|\d\d+) seconds)\. (?:Your best: |Your best yet: it was )(?:1 second|(?:[02-9]|\d\d+) seconds)\.$/);
  const best = await kept();
  expect(best).toBeLessThanOrEqual(first);
  // Another missing page, another visit: the best time is still there.
  await page.goto('/tikcets');
  await expect(page.locator('#stage')).toBeVisible();
  expect(await kept()).toBe(best);
  expect(problems).toEqual([]);
});

test('pointer or finger: the spot follows, a miss says so, a click or tap on the face finds it', async ({ page, hasTouch }) => {
  const problems = watch(page);
  await page.goto('/tickts');
  await knockThrice(page);
  const before = await stageState(page);
  await page.getByRole('button', { name: 'Find the understudy' }).click();
  await page.locator('#stage').scrollIntoViewIfNeeded();
  const { x, client } = await face(page);
  const box = await page.locator('#stage svg').boundingBox();
  // Far from the face first: a miss, in words.
  const away = { x: box.x + box.width * (x > 480 ? 0.12 : 0.88), y: box.y + box.height * 0.3 };
  const touch = hasTouch;
  if (touch) await page.touchscreen.tap(away.x, away.y);
  else await page.mouse.click(away.x, away.y);
  await expect(page.locator('.hunt__hint')).toHaveText(/^Nothing there\./);
  await expect(page.locator('#stage')).toHaveClass(/is-hunting/);
  if (touch) await page.touchscreen.tap(client.x, client.y);
  else await page.mouse.click(client.x, client.y);
  await expect(page.locator('.hunt__result')).toHaveText(/^Found .+, in (?:1 second|(?:[02-9]|\d\d+) seconds)\. That is the time to beat\.$/);
  // The lights come up, the understudy bows, and the stage is exactly as it was.
  await expect.poll(() => stageState(page), { timeout: 5_000 }).toEqual(before);
  await expect(page.locator('.hunt-hider')).toHaveCount(0);
  expect(problems).toEqual([]);
});

test('holding the light on it finds it too', async ({ page, isMobile }) => {
  test.skip(isMobile, 'a mouse hovering; the finger is covered by the tap above');
  const problems = watch(page);
  await begin(page);
  const { client } = await face(page);
  await page.mouse.move(client.x, client.y, { steps: 4 });
  await expect(page.locator('.hunt__result')).toHaveText(/^Found /, { timeout: 3_000 });
  // Played again at once, while the lights are still coming up: the new round keeps its dark and its hiding place.
  await page.getByRole('button', { name: 'Play again' }).click();
  await page.waitForTimeout(1600);
  await expect(page.locator('#stage')).toHaveClass(/is-hunting/);
  await expect(page.locator('#stage .hunt-hider')).toHaveCount(1);
  await expect(page.locator('#stage .hunt-layer')).toHaveCount(1);
  expect(problems).toEqual([]);
});

test('Escape on the follow-spot gives up the round, and the costume stays on', async ({ page }) => {
  const problems = watch(page);
  await begin(page, { keyboard: true });
  await expect(page.getByRole('application', { name: 'Follow-spot' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('.hunt__result')).toHaveText(/^It was .+ all along, breathing quietly\.$/);
  await expect(page.locator('.hunt__result')).toBeFocused();
  await expect(page.locator('#stage')).not.toHaveClass(/is-pulled/); // the stage's own Escape pulls the costume off
  await expect(page.locator('#stage')).not.toHaveClass(/is-hunting/);
  expect(problems).toEqual([]);
});

test('give up: the hiding place is revealed, and play again hides it somewhere else', async ({ page }) => {
  const problems = watch(page);
  await page.goto('/tickts');
  await knockThrice(page);
  const before = await stageState(page);
  await page.getByRole('button', { name: 'Find the understudy' }).click();
  const first = await face(page);
  await press(page, 'Give up');
  await expect(page.locator('.hunt__result')).toHaveText(/^It was .+ all along, breathing quietly\.$/);
  await expect(page.locator('#script')).toContainText('looks a little hurt that nobody found it');
  await expect.poll(() => stageState(page), { timeout: 5_000 }).toEqual(before);
  await press(page, 'Play again');
  await expect(page.locator('#stage')).toHaveClass(/is-hunting/);
  const second = await face(page);
  expect([second.x, second.y]).not.toEqual([first.x, first.y]);
  // The ways out stay open during the game: the strip's exits and the EXIT sign are links that still work.
  await expect(page.locator('#exit-sign')).toBeVisible();
  await expect(page.locator('#exits a').first()).toBeVisible();
  expect(problems).toEqual([]);
});

test('reduced motion: the spot jumps, nothing animates, the lights come straight up', async ({ page }) => {
  const problems = watch(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await begin(page, { keyboard: true });
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowUp');
  const running = await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length);
  expect(running).toBe(0);
  await press(page, 'Give up');
  await expect(page.locator('#stage .hunt-layer')).toHaveCount(0, { timeout: 500 });
  await expect(page.locator('#stage')).not.toHaveClass(/is-hunting|hunt-bow/);
  expect(await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length)).toBe(0);
  expect(problems).toEqual([]);
});

test('axe finds nothing wrong while the game is on, in every language', async ({ page }) => {
  const problems = watch(page);
  await begin(page, { keyboard: true });
  await page.keyboard.press('ArrowRight');
  let result = await new AxeBuilder({ page }).analyze();
  expect(result.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
  await page.getByRole('button', { name: 'BM' }).click();
  await expect(page.getByRole('button', { name: 'Mengalah' })).toBeVisible();
  await expect(page.locator('.hunt__hint')).toHaveText(/\S/);
  result = await new AxeBuilder({ page }).analyze();
  expect(result.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
  await press(page, 'Mengalah');
  await expect(page.locator('.hunt__result')).toHaveText(/sejak tadi/);
  expect(problems).toEqual([]);
});
