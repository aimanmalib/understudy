# Measured

Every number in the README comes from here. Measured on 29 November 2026 (UTC) on the build at the commit named in
each section; run the command to measure again.

## Status codes

```sh
npx playwright test test/e2e/status.spec.js --project=chromium                       # local server
BASE_URL=https://understudy.sasateguh.com npx playwright test test/e2e/status.spec.js --project=chromium
```

- 107 different missing addresses (the 100 in `test/unit/fixtures/urls.json` plus 7 more) answer 404 with the theatre
  locally.
- On the live site 104 of them are checked and all answer 404. The other three are `/%zz` and `/%` (refused by the
  host's proxy with 400 before nginx) and `//cast` (the proxy merges the slashes and serves the cast page).
- `HEAD` on a missing address: 404. Real pages: 200. Trailing slash or `.html` on a real page: one 301.
- Headers on the 404: `Content-Security-Policy` with `script-src 'self'`, `X-Content-Type-Options: nosniff`,
  `Referrer-Policy: no-referrer`, `Cache-Control: no-cache`, no `Set-Cookie`.

## Diagnosis

```sh
npm test
```

49 tests. 100 of 100 labelled addresses get the expected kind of mistake and the expected best page (the test fails
below 90%).

## Browser checks

```sh
npx playwright test
```

34 tests, each run in Chromium (1366×900) and iPhone 13 WebKit: 59 runs pass and 9 are skipped where one engine cannot
do the check (raw HTTP checks run once; WebKit on iOS has no Tab key; Playwright's Linux WebKit doesn't run the
offline service worker test or fire offline events), measured 30 November 04:15 UTC on commit `0cceee7`. Covered: the
way out on the first screen, the show, keyboard only, reduced motion (no running animations), axe-core, no horizontal
scroll and 44 px touch targets on the phone, the three languages, return visits and the curtain call, a secret role,
no JavaScript, offline after one visit, no console errors, no requests to other sites, the lighting desk, 360px wide,
the whisper through the curtain, the home page's stage coming alive (and staying still under reduced motion), the
`X-Understudy` header on the 404, pinning a note on the call board, the call board API refusing anything but JSON, the
secrets (typing boo, the moon), short or sideways screens (860×650, 750×342) where the stage must never cover the
prompt book, a typo that could be two pages (both offered, search finding the page behind a typo, a typo inside a
longer address), the ghost light's Morse after the show (and, under reduced motion, the tape printed at once with no
flicker), a short window with the browser tools docked below (1366×400, 1280×330) where the whisper stays on the stage
or is left out, the page's own Pause motion switch (nothing running, remembered after a reload), sharing the show and
the console cues (understudy.help(), knock, lights) and the tab title while away, a later visit's note from the call
board drifting into the show, typing sos and poking the understudy five times, the network going down mid-show, the
programme's link for every role and its hints for the secret ones, leaving through the stage door, and the ticket stub
downloaded as an SVG. The same suite runs against the live site with `BASE_URL`.

## Accessibility

axe-core 4.14 through `@axe-core/playwright` 4.14.0: 0 violations on the 404 in three costumes (`/tickts`, `/wp-admin`,
`/blog/my-first-post`, after the curtain rises) and on `/`, `/shows`, `/tickets`, `/cast`, `/notes`,
`/search?q=help`, in both engines.

## Lighthouse

```sh
npx lighthouse@13.6.0 https://understudy.sasateguh.com/ --only-categories=performance,accessibility,best-practices,seo
npx lighthouse@13.6.0 https://understudy.sasateguh.com/tickts --ignore-status-code --only-categories=performance,accessibility,best-practices
# add --preset=desktop for the desktop rows
```

| Page | Form factor | Performance | Accessibility | Best practices | SEO | LCP | CLS | TBT |
|---|---|---|---|---|---|---|---|---|
| `/` (live) | mobile | 100 | 100 | 100 | 100 | 0.9–1.0 s | 0 | 10–30 ms |
| `/` (live) | desktop | 100 | 100 | 100 | 100 | 0.3 s | 0 | 0 ms |
| `/tickts`, the live 404 itself | mobile | 100, 100 | 100 | 96 | – | 1.3–1.4 s | 0.021 | 40–50 ms |
| `/tickts`, the live 404 itself | desktop | 100, 100 | 100 | 96 | – | 0.3 s | 0.004 | 0 ms |

The home page rows were measured on 29 November 2026 between 17:33 and 17:40 UTC (the code of commit `9bc4c6b`). The
404 rows were measured on 30 November at 04:10 UTC on commit `0cceee7`, two runs each, with Lighthouse 13.6.0 driving
Playwright's Chromium (`CHROME_PATH=…/ms-playwright/chromium-1255/chrome-linux64/chrome`), load average 12–15 on the
build server, which shares its CPUs with other work.

Lighthouse refuses a document whose status is 404 unless told otherwise (`ERRORED_DOCUMENT_REQUEST`);
`--ignore-status-code` audits the real 404 anyway. Its one failing best-practices check is "errors in console": the
browser logs "Failed to load resource: the server responded with a status of 404" for the page itself, which is the
point of the page. SEO is not scored for the 404: it asks not to be indexed, on purpose. The 0.021 layout shift on
mobile is the Home button narrowing to an icon when the closest page appears beside it, which only happens when the
script runs after the first paint. Before `--ignore-status-code` was used, the same 404 was served with status 200 by
`scripts/serve-404-as-200.mjs` (measurement only) and scored 96–100 on mobile (4 runs) and 100 on desktop. The mobile
runs went from 82–90 to 98–99 on 29 November when the drifting dust stopped animating before the visitor's first move
and the costume behind the closed curtain started being drawn when the browser is idle.

## On a slow connection

Chromium with the network throttled through the DevTools Protocol, cold cache, a phone-sized window (390×664), the
live 404 (`/tickts-…`, a fresh address each run), two runs each, 30 November 2026 at 03:40 UTC (commit `1073c04`).
Times are page time from the start of navigation (Navigation Timing; the diagnosis is the first frame where the strip
shows it); bytes are what the document and its files transferred by the load event.

| Network | First paint (the strip and the ways out) | Diagnosis on screen | Load | Transferred by load |
|---|---|---|---|---|
| Slow 3G (400 ms, 400 kbit/s) | 1.63–1.65 s | 2.7 s | 3.5 s | 109 KB |
| Fast 3G (150 ms, 1.6 Mbit/s) | 0.66–0.68 s | 0.8 s | 1.1 s | 109 KB |

The first paint already has a way out: the strip's links are plain HTML and work before any script runs. The 109 KB
are the page (49 KB) and both font subsets (51 KB), the cardboard lettering's included, plus headers. On 29 November the
same measurement (by a different script, without page time) gave 1.7–1.8 s, 2.7 s, 2.7 s and 83 KB, before the
cardboard font was counted by load.

## Size

```sh
npm run build && for f in dist/404.html dist/assets/*.css dist/assets/*.js; do printf '%s %s\n' "$f" "$(gzip -9c "$f" | wc -c)"; done
```

First load of the 404 with gzip (`npm run check`, 30 November, 04:12 UTC, commit `0cceee7`): HTML 6.5 KB, CSS 8.4 KB,
JS 38.0 KB, 52.9 KB together (budget 54 KB; it was 40 KB until the status-code and emoji roles, the curtain whisper,
the spoken lines, the console ghost, the call board, the secrets, the on-air tab and the deep-address costumes took
the page from 39.1 to 46.6 KB on the night of 29 November; on 30 November "Also close" with typo-reading search added
0.5 KB, the Morse 1.1 KB, typos inside longer addresses 0.2 KB, and Pause motion, sharing, console cues, the call board
inside the show, the power cut, the stage door and the ticket stub 3.9 KB). The two font subsets
add 31.8 KB (IM Fell English, preloaded, every page) and 18.9 KB (Permanent Marker, only where cardboard is drawn).
No images or audio files are downloaded by any page except the favicon.
