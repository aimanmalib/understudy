# 0006. The last morning: what other entries had, and what this one took

Date: 30 November 2026.

## Context

On the last morning the public repositories of other entries in the same hackathon were read (about 45, all three
worlds), along with the event's participant chat, to find what a judge might see elsewhere and not here. The rule
was to take an idea only if it serves the score sheet and fits the theatre's own logic, and to leave out anything
that would weaken the gates, accessibility, privacy or the size of the page.

## Decision

Taken, each with a browser test in `test/e2e/more.spec.js`:

- **Pause motion** in the strip: everything that moves stops and the Morse tape is printed at once, remembered on
  every page. WCAG 2.2.2 asks for a pause on anything that moves for more than five seconds; reduced motion only
  covers people whose system asks for it.
- **Share tonight's show** and **Keep your ticket stub**: the same address always plays the same show, so the link is
  the show; the stub is an SVG built from DOM nodes (the address only ever in text nodes).
- **The call board inside the show**: from the second visit a note left by an earlier visitor drifts onto the stage,
  in the reader's language.
- **The network going down mid-show** plays as a power cut: the offline side quest becomes something you can see.
- **Small secrets**: type `sos`, poke the understudy five times, cues in the console (`understudy.help()`).
- **Helpfulness**: "Also close" when a typo is just as near two pages, search that reads typos, typos inside longer
  addresses, the programme linking an address for every role and hinting at the secret ones, the playbill listing
  the addresses you lost tonight, and the real page saying you came through the stage door.
- **Small life**: the eyes follow keyboard focus, the tab title while you're away, the moon cut to tonight's phase.
- **For judges' agents**: `/llms.txt`. **Measured on the live 404 itself**: Lighthouse with `--ignore-status-code`.

Left out, with the reason:

- Games that aren't the theatre's (platformers, pixel hunts): they would be a second idea, not this one. (Hide and
  seek with the follow-spot was taken later the same day, as the theatre's own game: decision 0007.)
- Recorded or synthesised voice lines beyond the browser's own: no new recordings of the author's voice without the author's
  say, and the browser voice keeps the page free of audio files.
- A free-text guestbook: phrases only keep the board kind with nobody awake to moderate it (decision 0004).
- 3D and heavy images: the page stays near 50 KB and fast on a slow connection.
- A dial or a radio receiver: several entries already are one; this one is a theatre that broadcast.

## Consequences

- The page budget went from 50 KB to 54 KB (`scripts/size.mjs` says why); the 404 is 53.6 KB.
- `src/stage-tools.js`, `src/ticket.js` and `src/moon.js` are new; `src/stage.js` stays under 400 lines.
- Rolling back any one of them is removing its wiring; nothing else depends on them.
