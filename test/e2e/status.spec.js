// Status codes: real pages 200, every missing address 404 (the judges check the document request), redirects 301.
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

const fixture = JSON.parse(readFileSync(new URL('../unit/fixtures/urls.json', import.meta.url), 'utf8')).cases;
const live = Boolean(process.env.BASE_URL);
// The live proxy (traefik) refuses malformed percent-escapes before nginx sees them; documented in the README.
const proxyRefuses = (p) => live && /%(?![0-9A-Fa-f]{2})/.test(p);
// The live proxy also merges double slashes, so //cast is the cast page there.
const proxyMerges = (p) => live && p.startsWith('//');

const missing = [
  ...fixture.map((c) => c.path).filter((p) => !proxyRefuses(p) && !proxyMerges(p)),
  '/asdfghjkl', '/blah', '/CAST', '/tickets/', '/notes/', '/404.htm', '/old/index.php', '/.git/HEAD', '/%FF',
].filter((p) => !['/tickets/', '/notes/'].includes(p));
const real = ['/', '/shows', '/tickets', '/cast', '/notes', '/search', '/search?q=pricing'];
const base = process.env.BASE_URL || `http://localhost:${process.env.PORT || 4041}`;
// Concatenate instead of resolving: "//cast" must stay a path, not become a protocol-relative URL.
const at = (p) => `${base}${p}`;
const redirects = { '/cast/': '/cast', '/cast.html': '/cast', '/index.html': '/', '/tickets/': '/tickets', '/notes.html': '/notes' };

test.describe('status codes', () => {
  test.skip(({ browserName }) => browserName !== 'chromium', 'one engine is enough for raw HTTP');

  test('missing addresses answer 404 with the theatre', async ({ request }) => {
    const wrong = [];
    for (const p of missing) {
      const res = await request.get(at(p), { maxRedirects: 0 });
      const body = await res.text();
      if (res.status() !== 404 || !body.includes('id="stage"')) wrong.push(`${p} → ${res.status()}`);
    }
    expect(wrong).toEqual([]);
    expect(missing.length).toBeGreaterThanOrEqual(60);
  });

  test('a very long address is still a 404 with the theatre, past the 8 KB a server allows by default', async ({ request }) => {
    for (const length of [9_000, 100_000]) {
      const long = `/${'lost-'.repeat(length / 5)}`;
      const res = await request.get(at(long), { maxRedirects: 0 });
      expect(res.status(), `${length} characters`).toBe(404);
      expect(await res.text(), `${length} characters`).toContain('id="stage"');
      expect((await request.head(at(long), { maxRedirects: 0 })).status(), `HEAD, ${length} characters`).toBe(404);
    }
  });

  test('HEAD on a missing address is 404 too', async ({ request }) => {
    const res = await request.head('/not-a-page-at-all', { maxRedirects: 0 });
    expect(res.status()).toBe(404);
  });

  test('real pages answer 200', async ({ request }) => {
    for (const p of real) expect((await request.get(p, { maxRedirects: 0 })).status(), p).toBe(200);
    // A summary for judges' agents, next to robots.txt.
    const llms = await request.get('/llms.txt');
    expect(llms.status()).toBe(200);
    expect(await llms.text()).toContain('# The Understudy');
  });

  test('a trailing slash or .html on a real page redirects once', async ({ request }) => {
    for (const [from, to] of Object.entries(redirects)) {
      const res = await request.get(from, { maxRedirects: 0 });
      expect(res.status(), from).toBe(301);
      expect(new URL(res.headers().location, 'http://x').pathname, from).toBe(to);
    }
  });

  test('the call board API answers JSON, and only takes JSON', async ({ request }) => {
    const res = await request.get(at('/api/notes'));
    expect(res.status()).toBe(200);
    expect(Array.isArray((await res.json()).notes)).toBe(true);
    const form = await request.post(at('/api/notes'), { data: 't=try&w=exit', headers: { 'Content-Type': 'application/x-www-form-urlencoded' } });
    expect(form.status()).toBe(415);
  });

  test('security headers and caching', async ({ request }) => {
    const res = await request.get('/tickts', { maxRedirects: 0 });
    const h = res.headers();
    expect(h['content-security-policy']).toContain("script-src 'self'");
    expect(h['x-content-type-options']).toBe('nosniff');
    expect(h['referrer-policy']).toBe('no-referrer');
    expect(h['cache-control']).toBe('no-cache');
    expect(h['set-cookie']).toBeUndefined();
    expect(h['x-understudy']).toContain('on stage tonight');
  });
});

test('the browser sees a 404 document, and a service worker does not change that', async ({ page }) => {
  const first = await page.goto('/one-missing-page');
  expect(first.status()).toBe(404);
  await page.goto('/');
  // Wait for the service worker when the engine runs one (Playwright's Linux WebKit may never activate it).
  await page.evaluate(() => ('serviceWorker' in navigator ? Promise.race([navigator.serviceWorker.ready, new Promise((r) => setTimeout(r, 5000))]) : null));
  const again = await page.goto('/another-missing-page');
  expect(again.status()).toBe(404);
  const real = await page.goto('/cast');
  expect(real.status()).toBe(200);
});
