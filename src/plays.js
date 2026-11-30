// The plays around the show, each in its own module, each given the same context by the stage (src/stage.js):
// { i18n, t, memory, sound, state, stage, verdict, costume, best, visit, signal, knock, togglePull, setLights,
//   applyLights, renderStrip, renderScript, remember, model, board, pageName, $ }.
// The stage fires 'show:open' on the #stage element when the curtain is up (first visit after the knock, or at once on
// a return visit); the plays section in the prompt book (#plays) is shown then.
import { wireHunt } from './hunt.js';
import { wireTelegraph } from './telegraph.js';
import { wirePrompter } from './prompter.js';
import { wireCurtainExit } from './curtain-exit.js';
import { wireHouse } from './house.js';

export function wirePlays(ctx) {
  for (const wire of [wireHunt, wireTelegraph, wirePrompter, wireCurtainExit, wireHouse]) wire(ctx);
}
