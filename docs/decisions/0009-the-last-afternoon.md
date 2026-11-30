# 0009. The last afternoon: blueprints from the strongest rivals

Date: 30 November 2026.

## Context

At 08:00 UTC, two and a half hours before the freeze, a second reading of the public entries found 77 new
repositories since the morning, and four of them strong: Floor 404 (an elevator to rooms where your typo is the clue),
Return to Sender (a ghost post office where every status code has its own page), good-404-page (a stealth game with a
Morse beacon) and Card Not Found (your address punched onto an IBM card). Four sub-agents read their code, and the code
of eight other entries, and each built what fit this theatre, in its own branch, with browser tests in Chromium and
iPhone 13 WebKit.

## Decision

- **Every common status code has a role** (from Return to Sender's per-code pages): thirteen more codes, from `/301`
  to `/504`, each with a cardboard costume and a line from real theatre (`/451` is refused a licence by the Lord
  Chamberlain, who licensed every new play in Britain from 1737 to 1968). The strip still says plainly what each code
  means; the status is still 404.
- **Find the understudy goes deeper** (from Floor 404, good-404-page, coral and Insert Disk 404): the letter your
  address lost is chalked beside the hiding place, later rounds slip away when the light passes close and misses, the
  clue grows when you struggle, and your best time is kept.
- **The keys and the source** (from several entries with shortcuts and help overlays): `?` lists every key the page
  answers to, `K`, `G`, `P` and `C` press its own buttons, and a switch turns the letters off (WCAG 2.1.4). Whoever
  views the source finds a note from backstage, with the stage drawn in ASCII.
- **Addresses in the site's other languages and odd letters** (Card Not Found reads Devanagari; Floor 404 its own
  menus): `/cari` is Malay for search and `/टिकट` Hindi for tickets; accents, full-width letters and invisible
  characters copied from a chat are read through and named.
- **The phone's first screen holds still** while the script writes the diagnosis, and the games build their boxes only
  when the curtain goes up, so a long address no longer shifts the page and less runs before the first paint.

Left out: a second full game (a stealth crossing like good-404-page's), recorded voice lines on the site, and anything
that would need the show to be watched before the way out is offered.

## Consequences

- The 404 went from 65.0 KB to 73.7 KB compressed; the budget in `scripts/size.mjs` is 75 KB, with each raise written
  down. The ways out are still plain HTML and come first.
- 49 roles, 32 of them secret; 32 kinds of mistake; 114 labelled addresses in the diagnosis fixture.
- Each part is its own commit and can be reverted alone: `src/hunt-clue.js`, `src/keys.js`, the `_languages` block in
  `content/synonyms.json`, `content/backstage.txt`, the status roles in `src/costume/`.
