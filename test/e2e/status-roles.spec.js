// Status codes typed as an address: every common code plays a role of its own (a cardboard costume and a line from a
// real theatre), the strip says in plain words what the code means and gives the way out, and the document stays an
// honest 404. Runs in Chromium and in iPhone 13 WebKit (playwright.config.js).
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { watch, knockThrice } from './helpers.js';

const ROLES = [
  { path: '/401', name: 'Unauthorized', meaning: 'you have to sign in before the server will answer', costume: 'stage door (status 401)', line: 'The stage door keeper doesn' },
  { path: '/451', name: 'Unavailable For Legal Reasons', meaning: 'Fahrenheit 451', costume: "censor's stamp (status 451)", line: 'the Lord Chamberlain has refused this page a licence' },
  { path: '/503', name: 'Service Unavailable', meaning: 'try again later', costume: 'dark-theatre sign (status 503)', line: 'the theatre is dark tonight' },
  { path: '/429', name: 'Too Many Requests', meaning: 'wait a little, then try again', costume: 'curtain-call tally (status 429)', line: 'too many curtain calls' },
];

for (const role of ROLES) {
  test(`${role.path} plays its own role, says what the code means, and is still a 404`, async ({ page }) => {
    test.setTimeout(90_000); // the whole show and a full axe pass; WebKit on a busy machine needs the room
    const problems = watch(page);
    const code = role.path.slice(1);
    const res = await page.goto(role.path);
    expect(res.status()).toBe(404);
    // Helpfulness first: the plain meaning and the way out, before any of the show.
    const why = page.locator('#why');
    await expect(why).toContainText(`${code} is an HTTP status code (${role.name}):`);
    await expect(why).toContainText(role.meaning);
    await expect(why).toContainText('Pages here have names, not numbers.');
    await expect(page.getByRole('link', { name: /Home/ }).first()).toBeInViewport();
    await knockThrice(page);
    // The costume: the code itself, in red marker, at the top of the cardboard.
    await expect(page.locator('#costume-art text').first()).toHaveText(code);
    await expect(page.locator('#stage')).toHaveClass(/is-secret/);
    const script = page.locator('#script');
    await expect(script).toContainText(role.costume, { timeout: 15_000 });
    await expect(script).toContainText(role.line, { timeout: 15_000 });
    // A new line fades in: let it finish, or axe measures the contrast of text that is still half transparent.
    await page.waitForTimeout(1500);
    const result = await new AxeBuilder({ page }).analyze();
    expect(result.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
    expect(problems).toEqual([]);
  });
}

// Copied out of a sentence, a code keeps its full stop ("try /451."), or arrives with an ending: the strip already read
// the code through it, and the costume has to play the same code, not "Item number 451..".
test('a code with a full stop or an ending after it still plays its own role, and /404. is the 404 page', async ({ page }) => {
  test.setTimeout(60_000);
  const problems = watch(page);
  for (const [path, code] of [['/451.', '451'], ['/500.html', '500']]) {
    expect((await page.goto(path)).status()).toBe(404);
    await expect(page.locator('#why')).toContainText(`${code} is an HTTP status code`);
    await knockThrice(page);
    await expect(page.locator('#costume-art text').first()).toHaveText(code);
    await expect(page.locator('#stage')).toHaveClass(/is-secret/);
  }
  await page.goto('/404.');
  await expect(page.locator('#why')).toContainText('You asked for the 404 page by name');
  expect(problems).toEqual([]);
});

test('the meaning follows the language, and Devanagari is never letter-spaced', async ({ page }) => {
  await page.goto('/503');
  await page.locator('.lang[data-lang="hi"]').click();
  const why = page.locator('#why');
  await expect(why).toContainText('503 एक HTTP स्टेटस कोड है (Service Unavailable): सर्वर फ़िलहाल');
  expect(await why.evaluate((el) => getComputedStyle(el).letterSpacing)).toMatch(/^(normal|0px)$/);
  await page.locator('.lang[data-lang="ms"]').click();
  await expect(why).toContainText('503 ialah kod status HTTP (Service Unavailable): pelayan sedang');
});

test('the programme keeps count: every status code has a riddle, and a found one leaves the list', async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto('/shows');
  await expect(page.locator('#status-hints li')).toHaveCount(17);
  await expect(page.locator('#status-hints')).toContainText('Refused a licence by the Lord Chamberlain.');
  await expect(page.locator('#secret-count')).toHaveText('Secret roles found: 0 of 32');
  await page.goto('/401');
  await knockThrice(page);
  await expect(page.locator('#repertoire')).toContainText('(1 of 32 secret)', { timeout: 15_000 });
  await page.goto('/shows');
  await expect(page.locator('#secret-count')).toHaveText('Secret roles found: 1 of 32');
  await expect(page.locator('#secret-list')).toContainText('stage door (status 401)');
  await expect(page.locator('#status-hints li')).toHaveCount(16);
  const result = await new AxeBuilder({ page }).analyze();
  expect(result.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
});
