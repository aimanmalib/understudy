<p align="center"><img src="docs/media/logo.svg" alt="" width="88" height="88"></p>

<h1 align="center">The Understudy</h1>

<p align="center"><strong>When a page doesn't show up, its understudy goes on.</strong> · <i>Bila halaman tidak muncul, pelakon gantinya naik pentas.</i><br>
<a href="https://youtu.be/5XtNRbFUaHs"><b>&#9654;&#xFE0E; screen recording, 58 s</b></a> · <a href="https://understudy.sasateguh.com/tickts">live 404</a> · <a href="docs/judge-pack.pdf">judge pack (PDF, 9 pages)</a> · <a href="#the-judges-visit-in-about-a-minute">the judge's visit</a> · <a href="docs/MEASURED.md">measurements</a> · <a href="docs/decisions/">decisions</a> · <a href="https://youtu.be/n8YsnHY-oFk">33-second cut</a></p>

<p align="center"><a href="https://understudy.sasateguh.com/tickts"><img src="https://img.shields.io/badge/live-understudy.sasateguh.com-9dff7a?labelColor=12090c" alt="Live: understudy.sasateguh.com"></a> <a href="https://hax.baby/hack404"><img src="https://img.shields.io/badge/404%20Hackathon-haX.baby-ff5c61?labelColor=12090c" alt="404 Hackathon by haX.baby"></a> <a href="LICENSE"><img src="https://img.shields.io/badge/licence-MIT-f1e6d6?labelColor=12090c" alt="MIT licence"></a> <a href="https://github.com/aimanmalib/understudy/actions/workflows/ci.yml"><img src="https://github.com/aimanmalib/understudy/actions/workflows/ci.yml/badge.svg" alt="CI: lint, unit tests and build"></a></p>

<p align="center">By Aiman Malib · <a href="#bahasa-melayu">Bahasa Melayu</a></p>

<p align="center"><a href="https://youtu.be/5XtNRbFUaHs"><img src="https://img.youtube.com/vi/5XtNRbFUaHs/hqdefault.jpg" width="480" alt="Play the 58-second screen recording on YouTube"></a><br><a href="https://youtu.be/5XtNRbFUaHs"><strong>▶ Watch the 58-second screen recording</strong></a>: the live site in a real browser, ending with the 404 in the Network panel and <code>curl -I</code>. Narration in my own cloned voice (AI). A 33-second cut: <a href="https://youtu.be/n8YsnHY-oFk">youtu.be/n8YsnHY-oFk</a>.</p>

A haunted-theatre 404 page, built for the [404 Hackathon by haX.baby](https://hax.baby/hack404) (29–30 November 2026).
World: **Haunted, "The Last Transmission"**.

**Live:** https://understudy.sasateguh.com · **A broken link to start with:** https://understudy.sasateguh.com/tickts

**At a glance**

- **The gates:** every missing address answers a real HTTP 404 with the theatre (118 of 118 checked on the live site,
  `/404` itself included); built during the event, first commit two minutes after kickoff; AI use and assets
  [disclosed](#ai-disclosure).
- **Weird:** the understudy plays the page you asked for, in a cardboard costume cut from your address: 49 roles, 32
  of them secret, every common HTTP status code among them. After the show the ghost light spells the way out in Morse.
- **Helpful:** before anything moves, the first screen says what went wrong in plain words and puts the closest page,
  Home, Back and Search first, with or without JavaScript. 32 kinds of mistake, 114 of 114 labelled addresses right,
  Malay and Hindi page names too.
- **Delight:** four games in the wings after the show (find the understudy with a follow-spot, a telegraph key, Line!,
  today's house), a curtain at the stage door, a call board, a ticket stub, `?` for the keys, a note in the page source.
- **Accessible and fast:** keyboard and screen reader first, reduced motion plus a Pause motion switch, three languages,
  0 axe violations, Lighthouse 100 on desktop and 87–99 on mobile, layout shift 0.001, the ways out on screen in 2 s
  on Slow 3G.
- **Craft:** plain HTML, CSS and SVG with small ES modules and no runtime dependencies; 59 unit tests and 99 browser
  tests (Chromium and iPhone WebKit) that also run against the live site; nine decision records; and
  [a picture of every check](docs/JUDGE-PACK.md) (also [as a 9-page PDF](docs/judge-pack.pdf)).

![Eleven seconds of the live site at /tickts: a slip of paper whispers through the closed red curtain, "Knock three times" is pressed, the curtain rises, the ON AIR lamp comes on, the ghost holds up a cardboard pricing page called Tickts, the prompt book fills with the script, and the ghost light starts printing T-I-C-K-E-T-S on a strip of telegraph tape.](docs/media/show.gif)

![The 404 page for /tickts after the show: the strip at the top says one letter went missing, with the ways out top right (a glowing green Go to Tickets, then Home, Back and Search); below, a dark stage with the ON AIR lamp lit, where a ghost holds up a cardboard pricing page called Tickts, and above the ghost light a strip of telegraph tape spells T I C K E T S in red Morse dots and dashes; on the right, the prompt book: "The ghost light starts to flicker, and not at random... It spells T-I-C-K-E-T-S."](docs/media/desktop-tickts.jpg)

![Three of the 49 roles, on stage: /418 as a cardboard teapot, /asdfgh as the keyboard with the pressed keys in red, and a unicorn emoji as a hand-made costume.](docs/media/roles.jpg)

This theatre broadcast its plays live on the radio, until the night it went dark. Theatres leave one bare bulb burning
on the empty stage overnight, the ghost light, and some say it is there so the theatre's ghosts can perform. Here the
ghost is the understudy: the actor who goes on when the lead doesn't show up. It reads the address you typed, works out
what went wrong, puts the way out on the first screen, and then goes on air as the page you wanted, in cardboard.
After the show, four games wait in the wings: find the understudy in the dark with a follow-spot, tap a page on the
telegraph key, prompt its forgotten line, and see how many lost visitors the house has had today.

**How it answers "The Last Transmission".** The Haunted brief: a missing address is the last frequency of a station
that went silent; build its receiver, let the visitor recover a fragment of the final broadcast, and leave a working
way home. The original place invented inside it:

| The Last Transmission | The Understudy |
|---|---|
| A station that went silent | A theatre that broadcast its plays live, until the night it went dark |
| Its receiver | The stage. Knock three times to tune in; the ON AIR lamp flickers on |
| A fragment of the final broadcast | The understudy's performance: the page you wanted, in cardboard, built from your address |
| One signal that still remembers the way back | The EXIT sign over the stage door, lit in tuning-phosphor green; and after the show the ghost light itself flickers the way out in Morse code, the way the station signed off |
| Bone-white lettering, red recording ink, a worn tuning scale; let the silence tell the story | The brief's palette (#12090c, #f1e6d6, #ff5c61, #9dff7a), red stage directions in a prompt book, an empty stage |

## Try these lost addresses

| Address | What the understudy works out |
|---|---|
| [`/tickts`](https://understudy.sasateguh.com/tickts) | One letter went missing: one "e" short of "tickets". Way out: Tickets |
| [`/shoe`](https://understudy.sasateguh.com/shoe) | One letter from "show" and from "shop": the way out is Shows, and the strip adds "Also close: Tickets" |
| [`/Cast`](https://understudy.sasateguh.com/Cast) | Addresses here are lowercase; "/Cast" and "/cast" are different doors |
| [`/notes/2019/old-post`](https://understudy.sasateguh.com/notes/2019/old-post) | /notes exists, nothing lives underneath it |
| [`/deep/lost/page`](https://understudy.sasateguh.com/deep/lost/page) | "lost" says it all. The costume is a cardboard breadcrumb trail, Home › Deep › ~~Lost~~ › Page, three doors deep |
| [`/x/y`](https://understudy.sasateguh.com/x/y) | Somebody testing: the test card, with the whole path on it |
| [`/our-pricing-plans`](https://understudy.sasateguh.com/our-pricing-plans) | "pricing" lives at Tickets on this site; the costume is a pricing page |
| [`/wp-admin`](https://understudy.sasateguh.com/wp-admin) | A robot's knock, looking for WordPress. The costume is a bank vault |
| [`/asdfgh`](https://understudy.sasateguh.com/asdfgh) | A hand landed on the keyboard; the costume is a cardboard keyboard with your keys marked |
| [`/test`](https://understudy.sasateguh.com/test) | The test passed; the costume is a TV test card |
| [`/404`](https://understudy.sasateguh.com/404) | The 404 page, played by itself. Still a 404 |
| [`/418`](https://understudy.sasateguh.com/418) | "418 is an HTTP status code (I'm a teapot), not a page." The costume is a cardboard teapot. Every common status code has a role of its own: [`/451`](https://understudy.sasateguh.com/451) is refused a licence by the Lord Chamberlain, [`/503`](https://understudy.sasateguh.com/503) is a dark theatre with the ghost light on, `/429` is too many curtain calls, `/500` faints, `/200` insists everything is fine |
| [`/null`](https://understudy.sasateguh.com/null) | What code writes when a value is missing. The understudy plays nothing at all (`/undefined` and `/NaN` too) |
| [`/🦄`](https://understudy.sasateguh.com/%F0%9F%A6%84) | Page names here are plain letters. The costume is your emoji, hand-made |
| [`/cari`](https://understudy.sasateguh.com/cari) | Malay for "search", and what the Malay menu calls Search: the strip says the word is Malay and the way out is Search. [`/टिकट`](https://understudy.sasateguh.com/%E0%A4%9F%E0%A4%BF%E0%A4%95%E0%A4%9F), Hindi for tickets, leads to Tickets the same way |
| [`/tíckets`](https://understudy.sasateguh.com/t%C3%ADckets) | Accents and full-width letters are read again in plain letters: Tickets. An invisible character copied out of a chat after `/tickets` is named and taken out |
| [`/radio`](https://understudy.sasateguh.com/radio) | A secret role from the brief's own world: a cardboard radio set tuned to 404 kHz, "the last transmission, live from a page that isn't here" |
| `/a-famous-tragedy` | Some roles aren't on the programme. The browser console has a hint |

## For the judges: every check, and where it is proven

| The brief asks | Here | Proven by |
|---|---|---|
| Gate 1: invented URLs on the live host load the custom 404 | nginx sends every address that isn't one of six real pages to the theatre (`deploy/nginx.conf`) | `status.spec.js` "missing addresses answer 404 with the theatre": 121 addresses locally, 118 on the live site |
| Gate 2: the document status is 404 (Network panel, Doc; `curl -I`) | `error_page 404 /404.html` keeps the status; `/404` and `/404.html` are 404 too | the same test, "HEAD on a missing address is 404 too", "the browser sees a 404 document, and a service worker does not change that" |
| Gate 3: built in the 24-hour window | first commit `f31dc38` at 11:49 UTC on 29 November, two minutes after kickoff | `git log --reverse` |
| Gate 4: AI and assets declared | [AI disclosure](#ai-disclosure) and [Credits](#credits) below | |
| A fresh tab with no history | Back appears only when there is somewhere to go back to; Home, Search and the closest page are always there | "first screen: what went wrong, and the way out" |
| Weirdness (30) | a real 404 that dresses up as the page you asked for, from your address; 49 roles, 32 secret (every common HTTP status code has its own); the ghost light that spells the way out in Morse; the visit arc to a curtain call, with notes from earlier visitors drifting onto the stage | `costume.test.js`, `morse.test.js`, "the show…", "secret roles", "after the show, the ghost light spells…", "returning visitors…" |
| Helpfulness (20) | plain words, the closest page, Home, Back and Search on the first screen, with or without JavaScript; 32 kinds of mistake, and addresses typed in Malay or Hindi; when a typo could be two pages, both, each with why; Search reads typos too | `diagnose.test.js` (114 labelled addresses, all right), "without JavaScript", "first screen…", "a typo that could be two pages…", "“Also close” says why…" |
| Craft (20) | small modules (the largest, `src/stage.js`, is 415 lines), content in JSON, decisions in `docs/decisions/`, ESLint, unit tests and the build in CI, no console errors; the same browser tests run against the live site | `npm run check`; every browser test fails on a console error; `BASE_URL=… npx playwright test` |
| Delight (15) | the knock, the curtain, the costume, the Morse tape, the lighting desk; four games in the wings after the show (find the understudy with a follow-spot, the telegraph key, Line!, today's house); the curtain falling as you leave; the call board, a ticket stub to keep and a show to share, the secrets (boo, sos, the moon, five pokes, cues in the console), the voice, the on-air tab, the network going down mid-show | `hunt.spec.js`, `telegraph.spec.js`, `house.spec.js`, `curtain.spec.js`, "the lighting desk…", "the call board…", "secrets for the curious…", "after the show, the ghost light spells…", "keep your ticket stub…", "the network goes down…"; pictures in [`docs/JUDGE-PACK.md`](docs/JUDGE-PACK.md) |
| Accessibility & performance (15) | keyboard first, screen-reader announcements, reduced motion and a **Pause motion** switch on the page (WCAG 2.2.2), AA contrast, 44 px targets; Lighthouse on the live 404 itself: Performance 87–99 on mobile (the blocking time moves with the shared host's load) and 100 on desktop, Accessibility 100, layout shift 0.001; the ways out on screen in 2.0 s on Slow 3G | "keyboard only…", "reduced motion…", "pause motion from the page…", "accessibility: no axe violations…", "phone and laptop…", [`docs/MEASURED.md`](docs/MEASURED.md) |

## The judge's visit, in about a minute

1. Open `/tickts`. Before anything moves, the first screen says what went wrong in plain words and offers four ways
   out: **Go to Tickets**, **Home**, **Back** (when there is history) and **Search** (a phone draws Home first, and Tab
   follows the drawing). The Network panel shows the
   document request as **404**, with an `X-Understudy` header, and the console has a ghost in it. A moment later a
   slip of paper comes through the curtain seam: "Psst. /tickts? I know that one. Knock three times and I'll do it
   for you." 
2. Press **Knock three times** once (in old theatres, three knocks on the stage floor start the show; one press plays
   all three), or click the curtain. The curtain rises, the ON AIR lamp and the microphone's red tally light come on,
   the understudy plays the page you wanted in cardboard, drops the act to tell you what really happened, and points
   to the stage door. A few seconds later the ghost light starts to flicker, and not at random: it's Morse, the way
   the station signed off on the night of the last transmission, and a strip of telegraph tape on the stage prints the
   dots and dashes and pencils in the letters: T-I-C-K-E-T-S, the way out. Turn **Sound** on first and the understudy
   speaks its lines on air, in your browser's own voice, over a little broadcast static, and you hear the Morse key.
3. Press **Escape** or **Pull the costume off**: the cardboard falls flat, and there was never a page behind it.
4. Play with the **lighting desk** in the prompt book: three faders for the house lights, the spotlight and the ghost
   light (keyboard: Tab to a fader, then the arrow keys). Bring the house lights up and look at the seats.
5. Below the lighting desk, **Games in the wings** have opened (a slip on the stage invites you to the first):
   **Find the understudy** (the house goes dark and it hides; look for it with a follow-spot, by pointer, finger or
   arrow keys), the **telegraph key** (tap a page in Morse, or type it, and its stage door opens), **Line!** (the
   understudy forgets its way out; prompt it, a near miss counts) and **today's house** (lost visitors today,
   counting you).
6. Get lost again. The second visit tonight opens straight away, the third tears the cardboard, the fourth hands you
   a marker (a search box: "you write the scene"), the fifth is a curtain call of every address you lost tonight and
   where each one leads. The prompt book counts the roles you've seen (49 in all, 32 of them secret), and
   [/shows](https://understudy.sasateguh.com/shows) ticks them off. **Get lost again** picks another missing address.
7. Look at the browser tab during the show: it's on air, with a red recording dot. Switch to another tab and its
   title says "Still on air… come back"; come back after a few seconds and the understudy was rehearsing someone
   else's page.
8. Read the **call board** at the bottom of the prompt book, and pin a note for the next lost visitor. From your second
   visit, a note pinned by someone lost here before drifts onto the stage during the show.
9. **Keep your ticket stub** (an SVG ticket for tonight's show at your address, with its seat, your performance
   number and the way out in Morse) or **Share tonight's show**. Then leave by any way out: the curtain falls, rises
   on the real page, and that page says you came through the stage door.
10. In the console, type `understudy.help()`: the stage takes cues from there (knock, pull, lights, signal, exit).
11. Press **Commentary** in the strip: numbered glow-tape labels on the stage say how each part works (the strip, the
    costume, the ghost light, the moon, the lights, the house count), and a screen reader gets the same notes as a list.
12. Press **?** for the keys: **K** knocks, **G** takes the way out, **P** pauses motion, **C** turns the commentary on,
    and a switch in the list turns the letters off. Then view the page source: there is a note from backstage.

## How it answers the score sheet

**Weirdness & originality.** The page never pretends: it is a real 404 that dresses up as the page you asked for,
built on the fly from the words in your address, with a one-off line for each costume. Same address, same costume;
different address, different show. Every detail comes from real theatre: the ghost light, the three knocks, the
prompt book in red cue ink, the curtain call, and secret roles from theatre superstition. It also answers the things
developers type to test a 404: status codes (`/418` is a teapot), `/null`, keyboard mashes, `/test`, emoji.

**Helpfulness while lost.** The plain strip is first in the page and needs no interaction and no JavaScript. It
names the address, explains the most likely mistake in one sentence, and puts the closest real page on the first
screen. When a typo is just as close to two pages ("shoe" is one letter from "show" and from "shop"), the strip
goes to the first and adds the other with the reason ("Also close: Tickets (“shop”, one letter off)"), and the Search way out reads typos too: `/search?q=tickts` lists
Tickets as the closest page instead of "nothing matches". The diagnosis checks the address against 32 kinds of mistake, in a fixed order: missing, extra, swapped or wrong letters, also in one word of a longer address (`/cheap-tikets`); stray brackets and quotes
copied from chat messages, and invisible characters copied with them; accents and full-width letters; page names in
Malay or Hindi ("cari", "टिकट"); wrong letter case; `.php` and `.html` endings; double slashes; paths that go deeper than
a real page; other names for a page ("pricing" → Tickets); features this site doesn't have (login, admin, API);
robots probing for WordPress or `.env`; status codes; numbers; keyboard mashes. If you arrived by a link from another
site, the strip says so: that link is out of date, not you. On a phone the way out and the knock are both on the
first screen. Every missing address returns status 404, including `/404` and `/404.html`.

**Craft & code quality.** Small ES modules, no runtime dependencies, data in `content/*.json`, decisions in
`docs/decisions/`. 59 unit tests (114 labelled addresses, all classified correctly) and 99 browser tests run in
Chromium and iPhone 13 WebKit, against the local server and the live site. No console errors.

**Delight & interaction.** Eyes peeking through the curtain seam before the show (they follow your pointer), a
whisper through the seam, the costume named on the easel before anyone knocks, knocking on the curtain itself, the
ON AIR lamp and the microphone's tally light, a lighting desk with real faders (house lights up: every seat is empty
except one), a repertoire of 49 roles to collect, the ghost's shadow on the back wall, the flickering bulb, a costume that falls
flat, the ghost light switched off (don't), the cardboard that tears on your third visit, a marker on the fourth,
and on the fifth the house lights come up and the pages you lost tonight stand on stage in cardboard. After the show
the ghost light sends the way out in Morse code, and a strip of telegraph tape prints it letter by letter. From the
second visit, a note from the call board drifts onto the stage. If the network goes down mid-show, every light dies
but the ghost light (it has its own battery) and the show goes on. The peeking eyes follow your pointer and your
keyboard focus. The cardboard moon backstage is cut to tonight's real phase of the moon. A ticket stub to keep, a show
to share, the programme links an address for every role (with a hint for each secret one), and the playbill lists the
addresses you lost tonight and where each one leads. Once the show is over, four games wait in the wings: find
the understudy in the dark with a follow-spot, tap a page on the telegraph key, prompt the understudy's forgotten
line, and see how many lost visitors the house has had today (your number goes on your ticket stub). Leave by any
way out and a red curtain falls, then rises on the page you arrive at. Synthesised
sound (off until you turn it on): the knocks, the bulb's hum, the curtain, the cardboard falling, applause, the Morse key, and the
understudy's lines spoken on air.

**Accessibility & performance.** The way out is reachable by keyboard before the show, the script is real text
announced politely to screen readers, reduced motion turns every animation off and so does the page's own **Pause
motion** switch (remembered, for anyone whose system doesn't ask for it), sound is opt-in, colours pass
WCAG AA, buttons and form controls are at least 44 px tall, Windows contrast themes keep an edge on every control,
and the 404 is about 74 KB compressed before its two small font subsets (124 KB with them), with no images or audio
files. Numbers below.

## Side quests

- [x] **It knows the way back.** The diagnosis and the closest real page, on the first screen.
- [x] **Sound, with a mute.** Off by default, with a visible toggle.
- [x] **Works offline.** After one visit, a service worker keeps the theatre; a missing page offline still gets
      the understudy (and still answers 404). Lose the network during the show and the theatre plays it as a power
      cut: the lights die, the ghost light stays on, the show goes on.
- [x] **A secret for the curious.** A key, a code and a click, as the brief puts it: thirty-two roles that aren't on
      the programme (the programme counts the ones you've found), type **boo** or **sos** during the show, click the
      **moon** backstage (it's cardboard too), poke the understudy five times, a lead hiding in the audience, a ghost
      and cues in the console (`understudy.help()`), and an `X-Understudy` header.
- [x] **Lost in three languages.** English, Bahasa Melayu and हिंदी: the strip, the script and every page.
- [x] **The guestbook of the lost.** The call board in the prompt book: notes pinned by the last people who got
      lost here, and a way to leave one for the next. A note is made of phrases only ("Try the exit.", "Praise the
      ghost light!"), so nothing pinned can be unkind, and it reads in the reader's own language: pinned in Malay,
      read in Hindi. The home page shows the latest three, and from your second visit a note drifts into the show
      itself. Your own lost addresses come back in the curtain call. See
      [`docs/decisions/0004-the-call-board.md`](docs/decisions/0004-the-call-board.md).

## 404 routing setup

The live site is plain files served by nginx (`deploy/nginx.conf`); there is no single-page-app fallback that could
answer 200.

- The six real pages are listed explicitly: `location = /` and `location ~ ^/(shows|tickets|cast|notes|search)$`
  serve their `.html` files. A unit test checks that this list matches `content/routes.json`.
- Every other address falls through to `location / { return 404; }`, and `error_page 404 /404.html;` serves the
  theatre with the 404 status kept. `location = /404.html { internal; }` means asking for `/404.html` directly is a
  404 too, never a 200 copy of the error page.
- Assets live under `/assets/` with hashed names. A missing asset answers 404 like any other address (with the
  theatre, so someone who types one still gets help), and the 404 page loads its CSS, JS and fonts from absolute
  paths that work at any depth (`/deep/lost/page`).
- `server.js` repeats the same rules for `npm start`; the service worker passes the network's 404 through untouched.

```sh
curl -sI https://understudy.sasateguh.com/this-route-does-not-exist | head -1    # HTTP/2 404
curl -sI https://understudy.sasateguh.com/deep/lost/page | head -1               # HTTP/2 404
```

## Status codes

| Request | Answer |
|---|---|
| `/`, `/shows`, `/tickets`, `/cast`, `/notes`, `/search` | 200 |
| Any other address, including `/404`, `/404.html`, `/Cast`, `/tickets/vip`, `HEAD` requests | 404 with the theatre |
| A real page with a trailing slash or `.html` (`/cast/`, `/cast.html`, `/index.html`) | 301 to the clean address, once |

## Tests and measurements

From [`docs/MEASURED.md`](docs/MEASURED.md), with the commands that produced each number.

| What | Result |
|---|---|
| Size budget (`npm run check`) | 404 first visit 74.3 KB compressed (budget 75 KB), font subsets 49 KB (budget 60 KB) |
| Missing addresses answering 404 with the theatre | 121 of 121 locally; 118 of 118 on the live site (three behave differently behind the proxy, see Limitations) |
| Diagnosis accuracy on the labelled fixture | 114 of 114 |
| axe-core violations (404 in three costumes, all six pages; Chromium and WebKit) | 0 |
| Lighthouse, home page (live) | Mobile: Performance 94–100 · Accessibility 100 · Best practices 100 · SEO 100. Desktop: 100 · 100 · 100 · 100 |
| Lighthouse, the live 404 itself (`--ignore-status-code`) | Mobile: Performance 87–99 · Accessibility 100 · Best practices 96 · layout shift 0.001. Desktop: 100 · 100 · 96 (the one failing check is the browser logging the page's own 404 status) |
| First load of the 404, compressed | about 74 KB (HTML 7.1 KB, CSS 11.2 KB, JS 55.9 KB), plus about 50 KB of fonts (two subsets) |
| On Slow 3G (400 ms, 400 kbit/s), cold, live | First paint with the ways out in 2.0 s, diagnosis at 3.2–3.3 s, 135 KB by load (fonts included) |
| Requests to other sites, cookies | 0, 0 |

## Run it

```sh
npm ci
npm start                 # builds dist/ and serves http://localhost:4040 (try /tickts)
npm test                  # unit tests (node:test)
npx playwright install chromium webkit
npx playwright test       # browser tests against the local server
BASE_URL=https://understudy.sasateguh.com npx playwright test    # the same against the live site
```

With Docker, after `npm run build`:

```sh
docker build -f deploy/Dockerfile -t understudy .
docker run --rm -p 8080:8080 understudy      # http://localhost:8080/anything
```

That image is the static theatre only; the call board then says it is backstage. `npm start` runs both.

## How it works

```text
GET /tickts
  │  nginx: not one of the six real routes → return 404 → error_page 404 /404.html (status stays 404)
  ▼
404.html  the strip (what went wrong, the ways out) works on its own
  │
  ├─ src/diagnose.js       32 kinds of mistake, checked in order; data in content/*.json
  │                        "tickts" → typo, missing "e" → best page /tickets
  ├─ src/match.js          Damerau–Levenshtein distance + synonyms → the closest real page, and any just as close
  ├─ src/costume/index.js  words in the address → costume; an FNV-1a seed keeps it the same every visit
  ├─ src/costume/art.js    the drawing on the cardboard, as a list of SVG shapes (text only ever in text nodes);
  │                        the drawings are in draw-ordinary.js and draw-secret.js, the marker kit in shapes.js
  ├─ src/stage.js          the strip, the knocks, the curtain, the costume, the lighting desk, return visits
  ├─ src/prompt-book.js    the script: built from the show's state, revealed line by line, announced, spoken
  ├─ src/stage-extras.js   the whisper, the secrets, the idle nudge, the tab return, the ambient motion
  ├─ src/signal.js         after the show, the ghost light's Morse and its tape (timing from src/morse.js)
  ├─ src/stage-tools.js    Pause motion, sharing, the ticket stub (src/ticket.js), the tab while away, console cues
  ├─ src/moon.js           tonight's phase of the moon, for the cardboard one backstage
  ├─ src/plays.js          the games in the wings once the show is over: src/hunt.js (find the understudy),
  │                        src/telegraph.js (the telegraph key), src/prompter.js (Line!), src/house.js (today's
  │                        house, from /api/house), src/invite.js (the slip on the stage that leads to them)
  ├─ src/curtain-exit.js   the curtain at the stage door; it rises on the next page (a cross-document view transition)
  ├─ src/commentary.js     the director's commentary; src/haptics.js, the knock and the key felt on a phone
  └─ src/callboard.js      the call board; notes come from /api/notes (api/server.mjs, behind the same nginx)
```

Everything someone may want to change without touching code is in `content/`: the real routes, other names for
pages, robot probes, missing features, words the understudy won't wear, every sentence in three languages, and
every costume's lines. `site.json` holds the address, repository and the "Get lost" destinations.

```text
content/      routes, synonyms, robot probes, copy (i18n/), costume lines (costumes/)
pages/        page templates; the build fills in the copy
src/          ES modules, none over 420 lines (diagnosis, matching, costumes, stage, prompt book, sound, languages,
              memory, call board, games, service worker); styles/ is one stylesheet in thirteen ordered parts
api/          the call board's store, the house count and their tiny server (no dependencies)
scripts/      build.mjs (esbuild), images.mjs (icons and the social card from the live stage), judge-pack.mjs
deploy/       nginx.conf, headers.inc, Dockerfile
test/unit/    node:test; test/e2e/: Playwright
docs/         decisions/, MEASURED.md, media/
.pagar/       the author's build-standards baseline (file sizes, duplicates), read by the author's own tooling
```

## Limitations

- The host's proxy refuses addresses with a broken percent-escape (`/%zz`, `/100%`) before nginx sees them: browsers
  show a connection error (HTTP/2 PROTOCOL_ERROR) and curl over HTTP/1.1 gets a plain 400, so on the live site those
  never reach the theatre (locally they do, with their own explanation). `/100%25` works. It also merges double
  slashes, so `//cast` shows the cast page. See `docs/decisions/0003-hosting-and-the-proxy.md`.
- The two web fonts are Latin subsets. Hindi text uses the system's Devanagari fonts, so it looks a little different
  from one system to the next.
- The Malay and Hindi copy was translated with AI assistance and checked for meaning, not by a professional
  translator.
- The house count is a toy, not analytics: each address counts once per 10 seconds and the whole house at most 60
  times a minute, so a script could still run it up (or fill a minute) at that pace. Chrome doesn't keep a 404 in its
  back/forward cache, so coming Back to the 404 there is a new visit and a new show.
- Return-visit memory and the curtain call live in your browser only. Two things are shared: the call board, a tiny
  API that keeps the last 200 phrase notes (no IP addresses), and the house count, one number for the day; if the
  board is down the page says so, if the count is down the page says nothing, and the show carries on.

## AI disclosure

- **Claude (Anthropic)** helped plan before kickoff: a shortlist of ideas, the rules for reading an address, the
  scope and the checks. No code or design was made before kickoff.
- **Aiman Malib** picked this idea from the shortlist and directs the project.
- **Claude Code** (Anthropic's coding agent, model Claude Opus 5.5; one early CI-config commit, `41e5d2b`, by Claude Fable 5.1) did the work during the event: it fitted the idea
  to the Haunted world from the brief released at kickoff, and wrote the code, the tests, the page copy, the Malay
  and Hindi translations, the drawings (as SVG code) and this README. Commits are spread across the event; the first
  code arrived in one batch of four commits about half an hour after kickoff.
- On the last day, Claude Code also read the public repositories of other entries and the event's participant chat
  to find what this one lacked, and ran several Claude Code sub-agents in parallel to build the games in the wings,
  the curtain, the extras and the last afternoon's upgrades, and to red-team the result (decisions 0006 to 0009 list
  what was taken and what was left out).
- **ElevenLabs** (a voice clone of the author, made by the author) reads the narration of the optional 60-second
  screen recording, and its speech-to-text (Scribe) was used to check that the narration says what the script says.
  The recording itself is the live site in a real browser.
- No AI runs on the live site. Every line the understudy says comes from files in `content/`; with sound on, the
  browser's own built-in text-to-speech voice reads those lines (Web Speech API, on the visitor's device).

## Credits

Built during the 404 Hackathon by haX.baby, 29–30 November 2026. First commit `f31dc38` at 11:49 UTC on 29 November,
two minutes after kickoff. Served by [nginx](https://nginx.org); built with [esbuild](https://esbuild.github.io);
tested with [Playwright](https://playwright.dev) and [axe-core](https://github.com/dequelabs/axe-core). Headings
are set in [IM Fell English](https://github.com/google/fonts/tree/main/ofl/imfellenglish) (SIL Open Font License),
the cardboard lettering in [Permanent Marker](https://github.com/google/fonts/tree/main/apache/permanentmarker) by
Font Diner (Apache License 2.0); both subset files and their licences are in `src/fonts/`. The call board's notes made
only of set phrases are a nod to the message system in FromSoftware's *Dark Souls*. The ghost
light tradition, *les trois coups*, the Scottish play and Yorick belong to the theatre. The knocks in the optional screen
recording are Kenney impact sounds (CC0).

## Bahasa Melayu

**The Understudy** ialah halaman 404 bertema teater berhantu, dibina untuk 404 Hackathon oleh haX.baby (dunia Haunted,
"The Last Transmission"). Bila sesuatu halaman tidak muncul, pelakon gantinya naik pentas: ia membaca alamat yang anda
taip, menerangkan dalam bahasa mudah apa yang salah, dan meletakkan jalan keluar di skrin pertama. Kemudian ia memakai
kostum kadbod halaman yang anda cari. Selepas persembahan, lampu hantu mengeja jalan keluar dalam kod Morse, dan empat
permainan menunggu di sayap pentas: cari pelakon ganti dalam gelap dengan lampu sorot, kunci telegraf, «Line!» dan
kiraan penonton hari ini. Setiap kod status HTTP yang biasa ada peranannya sendiri (cuba `/451`). Setiap alamat yang
hilang memulangkan status 404 sebenar. Laman ini tersedia dalam bahasa Inggeris, Bahasa Melayu dan Hindi:
tekan **BM** di jalur atas. Cuba alamat yang rosak: https://understudy.sasateguh.com/tickts

## License

[MIT](LICENSE)
