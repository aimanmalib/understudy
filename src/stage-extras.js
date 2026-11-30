// The small things around the show: the whisper through the curtain before it, the secrets for the curious (type
// "boo", click the moon), the nudge when nobody moves, the reaction when you come back to the tab, "Get lost again",
// the cue under the prompt book, and the ambient motion that waits for the visitor's first move.
// Each beat goes into the script through remember(), so it is read out, announced and spoken like the rest.

import { $, prefersReducedMotion } from './stage-kit.js';
import { clip } from './text.js';
import { moonPhase, moonPath } from './moon.js';

export function wireExtras({ i18n, state, stage, costume, verdict, sound, site, remember, model, bookCue, knock, signal }) {
  const t = i18n.t;

  // ---- Before the show: a whisper through the curtain seam. The understudy already knows which page you wanted.
  // Decoration only (aria-hidden): the same invitation is the knock button and its hint in the prompt book.
  let psstTimer = 0;
  let calling = false; // nobody has knocked after a while: the second whisper, and the knock button calls
  const psstText = () => {
    if (calling) return t('stage.psst2');
    return costume.blocked ? t('stage.psstAny') : t('stage.psst', { path: clip(verdict.path || location.pathname, 22) });
  };
  function showPsst() {
    if (state.open || state.knocks > 0) return;
    const bubble = document.createElement('p');
    bubble.className = 'psst';
    bubble.id = 'psst';
    bubble.setAttribute('aria-hidden', 'true');
    bubble.textContent = psstText();
    // A tap on the note knocks, like a tap on the curtain (the knock button in the book is the keyboard's way).
    bubble.addEventListener('click', knock);
    stage.append(bubble);
    // Still no knock after a while: the understudy asks once more, and the knock button pulses (not under reduced motion).
    psstTimer = setTimeout(() => {
      if (state.open || state.knocks > 0) return;
      calling = true;
      bubble.textContent = psstText();
      $('knock').classList.add('is-calling');
    }, 9000);
  }
  function hidePsst() {
    clearTimeout(psstTimer);
    $('psst')?.remove();
    $('knock').classList.remove('is-calling');
  }
  const afterLoad = (fn) => (document.readyState === 'complete' ? fn() : window.addEventListener('load', fn, { once: true }));
  if (!state.open) afterLoad(() => { psstTimer = setTimeout(showPsst, 1200); });

  window.addEventListener('pagehide', () => sound.quiet());

  // Leave the tab and come back after the show: the understudy is caught rehearsing someone else's page. Once.
  let hiddenAt = 0;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { hiddenAt = Date.now(); return; }
    if (hiddenAt && Date.now() - hiddenAt > 2500 && state.revealed >= model().length) remember('returned');
  });

  // Side by side, the book scrolls on its own; a cue at its foot says the lighting desk, the games and the call board
  // are below.
  document.querySelector('.book__page').addEventListener('scroll', bookCue, { passive: true });
  window.addEventListener('resize', bookCue, { passive: true });
  $('book-more').addEventListener('click', () => $('desk').scrollIntoView({ block: 'start', behavior: prefersReducedMotion() ? 'auto' : 'smooth' }));

  // Secrets for the curious (the brief: "a key, a code, a click"). A code: type "boo" during the show.
  let typed = '';
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1 || /^(input|textarea|select)$/i.test(e.target?.tagName || '')) return;
    typed = (typed + e.key.toLowerCase()).slice(-3);
    // SOS: the ghost light answers the only way it knows, with the way out once more.
    if (typed === 'sos' && state.open) {
      signal.again();
      remember('sos');
      return;
    }
    if (typed !== 'boo' || !state.open) return;
    stage.classList.remove('is-booed');
    void stage.getBoundingClientRect();
    stage.classList.add('is-booed');
    setTimeout(() => stage.classList.remove('is-booed'), 700);
    remember('boo');
  });

  // Too much attention: poke the understudy five times in three seconds and it jumps out of its skin.
  let pokes = [];
  $('actor').addEventListener('click', () => {
    if (!state.open) return;
    const now = Date.now();
    pokes = [...pokes.filter((at) => now - at < 3000), now];
    if (pokes.length < 5) return;
    pokes = [];
    stage.classList.remove('is-booed');
    void stage.getBoundingClientRect();
    stage.classList.add('is-booed');
    setTimeout(() => stage.classList.remove('is-booed'), 700);
    remember('poked');
  });

  // The network goes down mid-show: every light dies but the ghost light (its own battery), and the show goes on.
  window.addEventListener('offline', () => { stage.classList.add('is-power-cut'); remember('powerCut'); });
  window.addEventListener('online', () => { stage.classList.remove('is-power-cut'); remember('powerBack'); });

  // The props department cut tonight's moon: the cardboard backstage has the real phase of the moon.
  $('moon-body').querySelector('path')?.setAttribute('d', moonPath(moonPhase()));

  // A click: the moon hanging backstage is cardboard too.
  $('moon-body').addEventListener('click', () => {
    if (!state.open || $('moon-body').classList.contains('is-fallen')) return;
    $('moon-body').classList.add('is-fallen');
    sound.play('fall');
    remember('moon');
  });

  // Nobody moves for 40 seconds after the show: the understudy points at the exit again, gently. Once.
  let idleTimer = 0;
  const restartIdle = () => {
    clearTimeout(idleTimer);
    if (!state.events.includes('idle')) idleTimer = setTimeout(() => { if (state.open && !document.hidden) remember('idle'); }, 40_000);
  };
  for (const type of ['pointermove', 'pointerdown', 'keydown', 'scroll', 'touchstart']) window.addEventListener(type, restartIdle, { passive: true });
  restartIdle();

  // "Get lost again": another missing address, another costume.
  $('lost-again').addEventListener('click', (e) => {
    const words = (site?.getLostWords || []).filter((w) => `/${w}` !== location.pathname);
    if (!words.length) return;
    e.preventDefault();
    location.href = `/${words[Math.floor(Math.random() * words.length)]}`;
  });

  // Ambient motion (the drifting dust, the flickering bulb) starts with the visitor's first move after the page has
  // settled: nothing repaints the stage every frame while it loads, or while nobody is there to see it.
  const wake = ['pointermove', 'pointerdown', 'keydown', 'touchstart', 'wheel', 'scroll'];
  afterLoad(() => setTimeout(() => {
    const go = () => {
      for (const type of wake) window.removeEventListener(type, go, { capture: true });
      stage.classList.add('is-alive');
    };
    for (const type of wake) window.addEventListener(type, go, { capture: true, passive: true });
  }, 1500));

  return { hidePsst, psstText };
}
