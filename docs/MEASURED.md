# Measured

Every number in the README comes from here. Measured on 29 November 2026 (UTC) on the build at the commit named in
each section; run the command to measure again.

## Status codes

```sh
npx playwright test test/e2e/status.spec.js --project=chromium                       # local server
BASE_URL=https://understudy.sasateguh.com npx playwright test test/e2e/status.spec.js --project=chromium
```

- 100 missing addresses (the 94 in `test/unit/fixtures/urls.json` plus 6 more) answer 404 with the theatre locally.
- On the live site 97 of them are checked and all answer 404. The other three are `/%zz` and `/%` (refused by the
  host's proxy with 400 before nginx) and `//cast` (the proxy merges the slashes and serves the cast page).
- `HEAD` on a missing address: 404. Real pages: 200. Trailing slash or `.html` on a real page: one 301.
- Headers on the 404: `Content-Security-Policy` with `script-src 'self'`, `X-Content-Type-Options: nosniff`,
  `Referrer-Policy: no-referrer`, `Cache-Control: no-cache`, no `Set-Cookie`.

## Diagnosis

```sh
npm test
```

94 of 94 labelled addresses get the expected kind of mistake and the expected best page (the test fails below 90%).

## Browser checks

```sh
npx playwright test
```

17 tests, each run in Chromium (1366×900) and iPhone 13 WebKit: 27 runs pass, 7 are skipped where one engine cannot
do the check (raw HTTP checks run once; WebKit on iOS has no Tab key; Playwright's Linux WebKit doesn't run the
offline service worker test). Covered: the way out on the first screen, the show, keyboard only, reduced motion (no
running animations), axe-core, no horizontal scroll and 44 px touch targets on the phone, the three languages,
return visits and the curtain call, a secret role, no JavaScript, offline after one visit, no console errors, no
requests to other sites.

## Accessibility

axe-core 4.14 through `@axe-core/playwright` 4.14.0: 0 violations on the 404 in three costumes (`/tickts`, `/wp-admin`,
`/blog/my-first-post`, after the curtain rises) and on `/`, `/shows`, `/tickets`, `/cast`, `/notes`,
`/search?q=help`, in both engines.

## Lighthouse (mobile, simulated slow 4G)

```sh
npx lighthouse@13.6.0 https://understudy.sasateguh.com/ --only-categories=performance,accessibility,best-practices,seo
```

| Page | Performance | Accessibility | Best practices | SEO | LCP | CLS | TBT |
|---|---|---|---|---|---|---|---|
| `/` (live) | 97 | 100 | 100 | 100 | 0.8 s | 0.064 | 160 ms |
| 404 page | 98 | 100 | 100 | 54 | 0.8 s | 0 | 180 ms |

Lighthouse refuses to audit a document whose status is 404 (`ERRORED_DOCUMENT_REQUEST`), so the 404 row was measured
on the same `dist/404.html`, CSS and JS served with status 200 by a throwaway local server. Its SEO score is low on
purpose: the 404 page carries `noindex`, and the throwaway server had no `robots.txt`. The home page layout shift
came from the language buttons appearing; they now keep their space before JavaScript runs.

## Size

```sh
npm run build && for f in dist/404.html dist/assets/*.css dist/assets/*.js; do printf '%s %s\n' "$f" "$(gzip -9c "$f" | wc -c)"; done
```

First load of the 404 with gzip: HTML 4.2 KB, CSS 4.9 KB, JS 21.7 KB, about 31 KB together. No images, fonts or
audio files are downloaded by any page except the favicon.
