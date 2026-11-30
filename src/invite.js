// After the show the understudy whispers once more, on the stage itself: an invitation to the games in the wings, so
// nobody has to scroll the prompt book to find them. A tap on the slip starts the hunt (src/hunt.js). Decoration
// (aria-hidden), like the first whisper: the games themselves are real controls in the prompt book.
import { prefersReducedMotion } from './stage-kit.js';

const INVITE_AFTER_MS = 14_000; // after the curtain rises: the Morse has started, the show has been read
const INVITE_FOR_MS = 25_000;

export function wireInvite({ t, i18n, state, stage }) {
  let done = false;
  stage.addEventListener('show:open', () => {
    setTimeout(() => {
      const start = document.querySelector('#play-hunt button'); // the hunt's first button starts a round
      if (done || !start || start.hidden || !state.open || state.pulled || document.getElementById('invite')) return;
      done = true;
      const slip = Object.assign(document.createElement('p'), { id: 'invite', className: 'psst psst--invite' });
      slip.setAttribute('aria-hidden', 'true');
      const render = () => { slip.textContent = t('invite.psst'); };
      render();
      i18n.onChange(render);
      const go = () => {
        slip.remove();
        start.scrollIntoView({ block: 'center', behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
        start.click();
      };
      slip.addEventListener('click', go);
      start.addEventListener('click', () => slip.remove(), { once: true });
      stage.append(slip);
      setTimeout(() => slip.remove(), INVITE_FOR_MS);
    }, INVITE_AFTER_MS);
  });
}
