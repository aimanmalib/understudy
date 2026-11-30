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

## Consequences

- Rolling back haptics is removing `wireHaptics` from `src/plays.js`.
- The repertoire is 36 roles, 19 of them secret; the README counts follow. `docs/submission.md` (the text sent with
  the entry) still says 35 and 18.
