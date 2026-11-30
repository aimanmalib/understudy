# 0005. The ghost light sends the way out in Morse

Date: 30 November 2026.

## Context

The Haunted brief asks for "one signal that still remembers the way back". Until now that was the EXIT sign over the
stage door: right, but it is a sign, not a signal. The theatre's story already has a station that went silent on the
night of the last transmission, and one light that never goes out: the ghost light.

## Decision

- After the show (2.5 s after its last line), the ghost light flickers one word in International Morse code: the
  address of the way out, in capitals (`/tickets` → TICKETS, `/` → HOME). Letters only, so it reads the same in every
  language of the page.
- A strip of telegraph tape on the stage prints each dot and dash as the light sends it, and pencils in the letter
  when it is complete. The stage is decoration for screen readers; the script says the same thing in words ("It
  spells T-I-C-K-E-T-S"), so it is announced and, with sound on, the understudy's line is spoken. With sound on the
  dots and dashes also beep, like a radio operator's key.
- Timing follows the standard ratios (dot 1, dash 3, gaps of 1, 3 and 7) with a 200 ms unit: at most 2.5 flashes a
  second, under the three-flashes limit of WCAG 2.3.1, and the light only dims to 30 %, it never goes dark.
- It sends the word three times, then the light rests, steady, and the tape keeps the word: nothing repaints the
  stage for as long as the tab stays open.
- Under reduced motion the tape is printed at once and the light stays steady. A switched-off ghost light stays off.
- The code is two small modules: `src/morse.js` (the code table and the timing, tested in Node) and `src/signal.js`
  (the light, the tape, the beep). The page budget went from 48 to 50 KB for it; the page is 48.7 KB.

## Consequences

- The brief's "signal" is now literal and helpful at once: the strangest thing on the stage spells the way out.
- Rolling back is removing the `signal` beat from `src/prompt-book.js` and the `signalAfterShow` calls in
  `src/stage.js`; nothing else depends on it.
