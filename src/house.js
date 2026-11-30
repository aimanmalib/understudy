// The house count: how many people got lost here today, counting you. When the curtain goes up the page tells the
// house manager (POST /api/house, an empty JSON body: nothing about you) and reads back today's number. Offline, no
// answer within two seconds, or any trouble at all: the house manager says nothing, and the show goes on.
import { addBeats } from './beats.js';
import { LINE_GAP_MS, SIGNAL_AFTER_MS, prefersReducedMotion } from './stage-kit.js';

addBeats({ houseCount: ['house.countDir', null] });

let today = null;

/** Today's house once the house manager has answered (null until then, or for good when it can't). */
export const houseToday = () => today;

/** Count this show in, and return today's house, or null. Never throws, never logs. */
export async function countMeIn() {
  if (globalThis.navigator?.onLine === false) return null;
  const quit = new AbortController();
  const timer = setTimeout(() => quit.abort(), 2000);
  try {
    const res = await fetch('/api/house', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}', cache: 'no-store', signal: quit.signal });
    const n = res.ok ? (await res.json()).today : null;
    return Number.isSafeInteger(n) && n > 0 ? n : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export function wireHouse({ i18n, t, state, stage, remember, model, $ }) {
  let line = null;
  const heads = () => new Intl.NumberFormat(i18n.lang).format(today);

  function render() {
    if (today === null) return;
    if (!line) {
      line = document.createElement('p');
      line.className = 'house';
      $('play-house').append(line);
    }
    const form = new Intl.PluralRules(i18n.lang).select(today) === 'one' ? 'one' : 'other';
    line.textContent = t(`house.${form}`, { heads: heads() });
    // The beat in the script reads the number from here, so it follows a change of language too.
    state.beatParams = { ...state.beatParams, heads: heads() };
  }

  stage.addEventListener('show:open', async () => {
    today = await countMeIn();
    if (today === null) return;
    render();
    // The house manager's beat waits for the show's own lines and lets the ghost light's Morse go first.
    const cue = () => (state.revealed < model().length ? setTimeout(cue, 1000) : remember('houseCount'));
    const left = Math.max(0, model().length - state.revealed);
    setTimeout(cue, (prefersReducedMotion() ? 0 : left * LINE_GAP_MS) + SIGNAL_AFTER_MS + 1500);
  }, { once: true });

  i18n.onChange(render);
}
