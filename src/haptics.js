// Haptics: the knock and the telegraph key, felt in the hand where the browser can vibrate (Chrome on Android; Safari
// on iOS has no navigator.vibrate, so there nothing happens and nothing breaks). Three knocks are three short pulses
// in time with the sound; the key buzzes for as long as it is held, so a dot is felt short and a dash long.
// Only ever in direct response to the visitor's own press: the ghost light's Morse, the console cues and every timer
// stay unfelt. Pause motion and reduced motion stop it, as they stop everything that moves (a phone moving in the hand
// is motion too). The sound switch does not: the pulses are the knock and the key for whoever can't or won't hear
// them (a deaf visitor, a phone on silent), the way the tape prints what the key beeps. Sound stays opt-in for noise.
import { KNOCK_GAP_MS, prefersReducedMotion } from './stage-kit.js';

const PULSE_MS = 40;
export const KNOCKS = [PULSE_MS, KNOCK_GAP_MS - PULSE_MS, PULSE_MS, KNOCK_GAP_MS - PULSE_MS, PULSE_MS];
const HOLD_MS = 1000; // the longest a key press buzzes; letting go stops it sooner

/** Vibrate (0 stops). Quietly does nothing where it can't, or shouldn't: no API, motion paused, no press yet. */
export function buzz(pattern) {
  const nav = globalThis.navigator;
  if (typeof nav?.vibrate !== 'function' || nav.userActivation?.hasBeenActive === false) return false;
  if (pattern && prefersReducedMotion()) return false;
  try {
    return nav.vibrate(pattern);
  } catch {
    return false;
  }
}

export function wireHaptics({ state }) {
  // The knock: the button, the curtain, the eyes in the seam or the whisper. Caught on the way down, before the knock
  // itself runs, so only the press that starts the show is felt.
  document.addEventListener('click', (e) => {
    if (!state.knocks && !state.open && e.target.closest?.('#knock, #curtain, #peek, #psst')) buzz(KNOCKS);
  }, true);
  // The telegraph key (src/telegraph.js): pointer, or Space/Enter held on it.
  const onKey = (e) => e.target.closest?.('#tg-key');
  const isKey = (e) => e.key === ' ' || e.key === 'Enter';
  document.addEventListener('pointerdown', (e) => { if (!e.button && onKey(e)) buzz(HOLD_MS); });
  document.addEventListener('keydown', (e) => { if (isKey(e) && !e.repeat && onKey(e)) buzz(HOLD_MS); });
  for (const type of ['pointerup', 'pointercancel', 'keyup', 'focusout']) {
    document.addEventListener(type, (e) => { if (onKey(e) && (!e.key || isKey(e))) buzz(0); });
  }
}
