// The plays around the show, each in its own module, each given the same context by the stage (src/stage.js):
// { i18n, t, memory, sound, state, stage, verdict, costume, best, visit, signal, knock, togglePull, setLights,
//   applyLights, renderStrip, renderScript, remember, model, board, pageName, $ }.
// The stage fires 'show:open' on the #stage element when the curtain is up (first visit after the knock, or at once on
// a return visit); the plays section in the prompt book (#plays) is shown then. Two small extras ride along with the
// same context: haptics (the knock and the telegraph key, felt) and the director's commentary.
import { wireHunt } from './hunt.js';
import { wireTelegraph } from './telegraph.js';
import { wirePrompter } from './prompter.js';
import { wireCurtainExit } from './curtain-exit.js';
import { wireHouse } from './house.js';
import { wireInvite } from './invite.js';
import { wireHaptics } from './haptics.js';
import { wireCommentary } from './commentary.js';

/** The games section shows once a play has put something in it, and some fill in later (the house count). */
export function showPlays(section) {
  const fit = () => { section.hidden = ![...section.querySelectorAll('.play')].some((box) => box.childElementCount); };
  fit();
  new MutationObserver(fit).observe(section, { childList: true, subtree: true });
}

// At once: what works before the show (the stage door, the knock felt, the commentary switch in the strip) and what
// only waits for it (the house count, the invitation). The three games build their boxes when the curtain goes up:
// nobody sees them before the show, and the script before the first paint on a phone stays short (docs/MEASURED.md).
export function wirePlays(ctx) {
  ctx.stage.addEventListener('show:open', () => { for (const wire of [wireHunt, wireTelegraph, wirePrompter]) wire(ctx); }, { once: true });
  for (const wire of [wireCurtainExit, wireHouse, wireInvite, wireHaptics, wireCommentary]) wire(ctx);
}
