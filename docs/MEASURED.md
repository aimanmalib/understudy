# Measured

Every number in the README comes from here. Measured on 29 and 30 November 2026 (UTC) on the build at the commit named
in each section; run the command to measure again.

## Status codes

```sh
npx playwright test test/e2e/status.spec.js --project=chromium                       # local server
BASE_URL=https://understudy.sasateguh.com npx playwright test test/e2e/status.spec.js --project=chromium
```

- 121 different missing addresses (the 114 in `test/unit/fixtures/urls.json` plus 7 more) answer 404 with the theatre
  locally.
- On the live site 118 of them are checked and all answer 404. The other three are `/%zz` and `/%` (refused by the
  host's proxy with 400 before nginx) and `//cast` (the proxy merges the slashes and serves the cast page).
- `HEAD` on a missing address: 404. Real pages: 200. Trailing slash or `.html` on a real page: one 301.
- Headers on the 404: `Content-Security-Policy` with `script-src 'self'`, `X-Content-Type-Options: nosniff`,
  `Referrer-Policy: no-referrer`, `Cache-Control: no-cache`, no `Set-Cookie`.

## Diagnosis

```sh
npm test
```

59 tests. 114 of 114 labelled addresses get the expected kind of mistake and the expected best page (the test fails
below 90%).

## Browser checks

```sh
npx playwright test
```

99 tests, each run in Chromium (1366×900) and iPhone 13 WebKit, 198 runs. Against the live site after the last
afternoon's merge (commit `6e8cf70`, 08:53–09:15 UTC, load average 38–108 on the shared build host): 171 runs passed,
15 were skipped (raw HTTP checks run once; WebKit on iOS has no Tab key; Playwright's Linux WebKit doesn't run the
offline service worker test or fire offline events; pinning a note on the live call board never runs), and 2 failed,
both on timing: the axe pass over seven pages ran out of its 90 seconds (it passed on its own against the final
release, `b8e82c1`), and the telegraph test, whose script holds the key for 60 ms dots and 450 ms dashes, had a dot
held too long by the busy machine (the key times each press by the event's own clock; the test passes when the host is
quieter, and failed the same way on the build before the last afternoon under the same load). The build before the last
afternoon (`da082ca`) ran 154 runs against the live site with none failed: 140 passed, 14 skipped. Covered: the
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
downloaded as an SVG. Added on 30 November afternoon: the four games in the wings (find the understudy by keyboard, pointer, finger and a
held light, giving up, reduced motion, axe in every language; the telegraph key by Space and by typing, SOS, Pause
motion stopping its answer; Line! with a near miss, a wrong answer's hint and Tell me; the house count's API and its
number on the ticket stub), the invitation slip (and its size on a phone), the curtain at the stage door (Enter,
modifier clicks, downloads, reduced motion, Back from the back/forward cache), the reasons beside "Also close", Escape
inside a text box, Devanagari never letter-spaced, haptics, the /judge role and the director's commentary. Added on
the last afternoon: thirteen status codes each playing their own role (status, line, costume, axe), the hunt's chalked
clue, its harder rounds and the best time, the list of keys and its off switch, the note in the page source, addresses
in Malay and Hindi, accents and invisible characters, and the phone's strip holding still (layout shift under 0.05 for
a long address). The same suite runs against the live site with `BASE_URL`.

## Accessibility

axe-core 4.14 through `@axe-core/playwright` 4.14.0: 0 violations on the 404 in three costumes (`/tickts`, `/wp-admin`,
`/blog/my-first-post`, after the curtain rises) and on `/`, `/shows`, `/tickets`, `/cast`, `/notes`,
`/search?q=help`, in both engines; and in the states added on 30 November: find the understudy mid-round in every
language, the telegraph key and Line! opened and answered, Tickets after arriving through the stage door, and the
director's commentary on.

## Lighthouse

```sh
npx lighthouse@13.6.0 https://understudy.sasateguh.com/ --only-categories=performance,accessibility,best-practices,seo
npx lighthouse@13.6.0 https://understudy.sasateguh.com/tickts --ignore-status-code --only-categories=performance,accessibility,best-practices
# add --preset=desktop for the desktop rows
```

| Page | Form factor | Performance | Accessibility | Best practices | SEO | LCP | CLS | TBT |
|---|---|---|---|---|---|---|---|---|
| `/` (live) | mobile | 100, 94 | 100 | 100 | 100 | 0.9–1.0 s | 0 | 10–290 ms |
| `/` (live) | desktop | 100 | 100 | 100 | 100 | 0.2 s | 0 | 0 ms |
| `/tickts`, the live 404 itself | mobile | 96, 87 | 100 | 96 | – | 1.6 s | 0.001 | 220–500 ms |
| `/tickts-lh-1796023426`, a long missing address | mobile | 99 | 100 | 96 | – | 1.6 s | 0.001 | 110 ms |
| `/tickts`, the live 404 itself | desktop | 100 | 100 | 96 | – | 0.5 s | 0.001 | 10 ms |

Measured on 30 November 2026 between 09:21 and 09:23 UTC on the live build of commit `b8e82c1` (everything in this
repository's final state), with Lighthouse 13.6.0 driving Playwright's Chromium
(`CHROME_PATH=…/ms-playwright/chromium-1255/chrome-linux64/chrome`), benchmark index 1100–1540, load average 25–35 on
the build server, which shares its CPUs with other work; the home page's first mobile run (100, 10 ms) is from 07:23
UTC at load 10. Blocking time is what moves between runs on a busy host; the layout shift no longer does. In the
morning, before the games (commit `0cceee7`, load average 12–15), the 404 scored 100 and 100 on mobile with 40–50 ms of
blocking time; the games and the last afternoon added about 19 KB of script, the games now build only when the curtain
goes up.

A longer address used to shift the page on a phone: the strip first showed the general sentence, then the script wrote
the diagnosis, a line or two taller (0.229 for `/tickts-lh-1796023426` at 07:22 UTC). Since commit `3d81b02` the
phone's strip keeps room for three lines of diagnosis and Home keeps its place, and the shift is 0.001; a browser
test (`test/e2e/shift.spec.js`) holds it under 0.05.

Lighthouse refuses a document whose status is 404 unless told otherwise (`ERRORED_DOCUMENT_REQUEST`);
`--ignore-status-code` audits the real 404 anyway. Its one failing best-practices check is "errors in console": the
browser logs "Failed to load resource: the server responded with a status of 404" for the page itself, which is the
point of the page. SEO is not scored for the 404: it asks not to be indexed, on purpose. Before `--ignore-status-code` was used, the same 404 was served with status 200 by
`scripts/serve-404-as-200.mjs` (measurement only) and scored 96–100 on mobile (4 runs) and 100 on desktop. The mobile
runs went from 82–90 to 98–99 on 29 November when the drifting dust stopped animating before the visitor's first move
and the costume behind the closed curtain started being drawn when the browser is idle.

## On a slow connection

Chromium with the network throttled through the DevTools Protocol, cold cache, a phone-sized window (390×664), the
live 404 (`/tickts-…`, a fresh address each run), two runs each, 30 November 2026 at 09:23 UTC (commit `b8e82c1`).
Times are page time from the start of navigation (Navigation Timing; the diagnosis is the first frame where the strip
shows it); bytes are what the document and its files transferred by the load event.

| Network | First paint (the strip and the ways out) | Diagnosis on screen | Load | Transferred by load |
|---|---|---|---|---|
| Slow 3G (400 ms, 400 kbit/s) | 1.98–2.00 s | 3.2–3.3 s | 4.0–4.1 s | 135 KB |
| Fast 3G (150 ms, 1.6 Mbit/s) | 0.82–0.95 s | 1.0–1.1 s | 1.3 s | 135 KB |

The first paint already has a way out: the strip's links are plain HTML and work before any script runs. The 135 KB
are the page (74 KB) and both font subsets (51 KB), the cardboard lettering's included, plus headers. At 07:26 UTC
(commit `da082ca`) the same measurement gave 1.83–1.91 s, 3.0 s, 3.8 s and 126 KB; at 03:40 UTC, before the games
(commit `1073c04`), 1.63–1.65 s, 2.7 s, 3.5 s and 109 KB; on 29 November
(by a different script, without page time) 1.7–1.8 s, 2.7 s, 2.7 s and 83 KB, before the cardboard font was counted by
load.

## Size

```sh
npm run build && for f in dist/404.html dist/assets/*.css dist/assets/*.js; do printf '%s %s\n' "$f" "$(gzip -9c "$f" | wc -c)"; done
```

First load of the 404 with gzip (`npm run check`, 30 November, 08:52 UTC, commit `6e8cf70`): HTML 7.1 KB, CSS 11.2 KB,
JS 55.3 KB, 73.7 KB together (budget 75 KB). It was 39.1 KB on the evening of 29 November; the status-code and emoji
roles, the curtain whisper, the spoken lines, the console ghost, the call board, the secrets, the on-air tab and the
deep-address costumes took it to 46.6 KB that night; on 30 November "Also close" with typo-reading search added 0.5 KB,
the Morse 1.1 KB, typos inside longer addresses 0.2 KB, Pause motion, sharing, console cues, the call board inside the
show, the power cut, the stage door and the ticket stub 3.9 KB (52.9 KB at 04:12 UTC); the four games in the wings, the
invitation, the curtain at the stage door and the reasons beside "Also close" about 10.3 KB; haptics, the /judge role and
the director's commentary 1.7 KB (65.0 KB at 07:05 UTC). On the last afternoon the status-code roles, the deeper hunt,
the keys, the addresses in Malay and Hindi and the reading of accents took it to 73.7 KB (HTML 7.1 KB, CSS 11.2 KB, JS
55.3 KB). The red team's last fixes (commit `fb36f34`, 10:33 UTC) took it to 74.2 KB (JS 55.9 KB), and the three cosmetic fixes in the reopened window (`9d185f5`, 12:10 UTC) to 74.3 KB. Each raise of the budget is written down, with its reason, in
`scripts/size.mjs`. The two font subsets
add 31.8 KB (IM Fell English, preloaded, every page) and 18.8 KB (Permanent Marker, only where cardboard is drawn).
No images or audio files are downloaded by any page except the favicon.
