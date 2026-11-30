// The plays around the show, each in its own module, each given the same context by the stage (src/stage.js):
// { i18n, t, memory, sound, state, stage, verdict, costume, best, visit, signal, knock, togglePull, setLights,
//   applyLights, renderStrip, renderScript, remember, model, board, pageName, $ }.
// The stage fires 'show:open' on the #stage element when the curtain is up (first visit after the knock, or at once on
// a return visit); the plays section in the prompt book (#plays) is shown then. Haptics (the knock and the telegraph
// key, felt in the hand) ride along with the same context.
import { wireHunt } from './hunt.js';
import { wireTelegraph } from './telegraph.js';
import { wirePrompter } from './prompter.js';
import { wireCurtainExit } from './curtain-exit.js';
import { wireHouse } from './house.js';
import { wireInvite } from './invite.js';
import { wireHaptics } from './haptics.js';

/** The games section shows once a play has put something in it, and some fill in later (the house count). */
export function showPlays(section) {
  const fit = () => { section.hidden = ![...section.querySelectorAll('.play')].some((box) => box.childElementCount); };
  fit();
  new MutationObserver(fit).observe(section, { childList: true, subtree: true });
}

export function wirePlays(ctx) {
  for (const wire of [wireHunt, wireTelegraph, wirePrompter, wireCurtainExit, wireHouse, wireInvite, wireHaptics]) wire(ctx);
}
