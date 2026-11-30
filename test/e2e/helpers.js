// Shared by the browser tests: watch a page for problems (errors, broken assets, requests to other sites), and knock.
import { expect } from '@playwright/test';

export function watch(page) {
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

export async function knockThrice(page) {
  // Only the first visit of the night starts behind a closed curtain; one press plays all three knocks.
  const knock = page.locator('#knock');
  if (await knock.isVisible()) await knock.click();
  await expect(page.locator('#stage')).toHaveClass(/is-open/);
}
