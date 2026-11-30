# 0007. Three small extras: haptics, a judge, the director's commentary

Date: 30 November 2026.

## Context

The owner approved three small extras for the last hours, each in the theatre's own logic and each with a browser
test in `test/e2e/extras.spec.js`. The page budget allowed about 2 KB (gzip) for all three together.

## Decision

**Haptics** (`src/haptics.js`). Where the browser can vibrate (Chrome on Android), the knock is three short pulses in
time with the three knocks, and the telegraph key buzzes for as long as it is held, so a dot is felt short and a dash
long. Safari on iOS has no `navigator.vibrate`: nothing happens there and nothing breaks.

- Only in direct response to the visitor's own press: the click that starts the knock (the button, the curtain, the
  eyes in the seam, the whisper) and the key going down. The ghost light's own Morse, the console cues and every timer
  are never felt.
- Pause motion and reduced motion stop it, as they stop everything that moves: a phone moving in the hand is motion too.
- The sound switch does not govern it. The pulses carry the knock and the key to whoever can't or won't hear them (a
  deaf visitor, a phone on silent), the way the tape prints what the key beeps; sound stays opt-in because it is
  noise for the people around you, and a pulse under your own finger isn't.
- Wired by listeners on the document (the knock is caught on the way down, before it runs), so `src/stage.js` and
  `src/telegraph.js` are untouched.

**A secret role for the judges** (`/judge`, `/judges`). The understudy plays a judge: a scorecard on a clipboard,
marked in pencil, that scores the visitor (getting lost 10, curiosity 11, the way home ticked) rather than asking for
anything. A generic judge: no event's name, logo or colours on the cardboard. `/judge` was free: the diagnosis reads it
as an unknown word with no close page (no typo of a real page), so nothing helpful is lost. It follows the other secret
roles: a word in `SECRET_ROLES`, a drawing in `draw-secret.js`, a line in each language, a name and a programme hint.
Secret-role addresses are not in the diagnosis fixture (it labels mistakes, not roles), so it isn't either.

**The director's commentary** (`src/commentary.js`, `src/styles/parts/commentary.css`). A switch in the strip,
next to Pause motion, called Commentary (not "notes": `/notes` is a real page). On, numbered labels in glow tape (the
way a dark stage marks its spots) sit by six parts of the stage, each with one sentence on how it works, checked
against the code: the strip (plain HTML, the answer without JavaScript and for screen readers), the costume (the words
of the address; same address, same costume), the ghost light (the way out in Morse after the show, printed on the
tape), the moon (tonight's real phase), the lights (the lighting desk; the ghost light always comes back on) and the
house count (shows started today, one number, nothing about the visitor).

- Real text, never decoration only: the stage is hidden from screen readers, so the same sentences are an `<ol>`
  after it, named "Director's commentary". On a stage under 640 px wide (a phone, a window with the browser tools
  docked to the side) the labels keep only their numbers and that list is shown under the stage; wider, the
  sentences are on the stage and the list is for screen readers only. Container queries decide both, so they agree.
- Places are classes with `cqi` positions (the picture's own coordinates divided by 9.6); `pointer-events: none` on
  the whole overlay, so every click lands on the stage. No inline styles (CSP).
- While it is on, a phone's pinned stage is not pinned: with the list under it, it would cover the prompt book.
  During the hunt the labels step aside (the house is dark for that game).
- Remembered in `src/memory.js` like Pause motion (`commentary` in `blank()` and `load()`); off removes both the labels
  and the list, so nothing is left behind.

## Consequences

- Rolling back haptics is removing `wireHaptics` from `src/plays.js`; the commentary, removing `wireCommentary` there
  and its button in `pages/404.html`.
- The page budget went from 64 KB to 66 KB (`scripts/size.mjs` says why): 63.1 KB before the three, 64.8 KB after.
- The repertoire is 36 roles, 19 of them secret; the README counts follow. `docs/submission.md` (the text sent with
  the entry) still says 35 and 18.
