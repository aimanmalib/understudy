// Leaving by the stage door: the curtain falls as you go, and rises on the page you reach (arrival() in pages.js).
// A plain click (or Enter) on a link to another page of this site drops a red velvet curtain with a gold fringe over
// the whole window, then the browser goes there. Everything else passes through untouched: modified and middle
// clicks, new tabs, downloads, links within this page, links that already handle themselves ("Get lost again"), and
// every link under reduced motion (the system setting or "Pause motion"), which navigates at once with no curtain.

import { prefersReducedMotion } from './stage-kit.js';

const GO_MS = 420; // the fall in curtain.css: the hem lands, then the browser goes (Enter waits under half a second)
const GIVE_UP_MS = 4000; // the next page never came (offline, stopped): the curtain goes back up

/** The curtain itself: decoration only, hidden from assistive technology, never in the way of a pointer. */
export function velvet(caption, motion) {
  const curtain = document.createElement('div');
  curtain.className = `door-curtain ${motion}`;
  curtain.setAttribute('aria-hidden', 'true');
  if (caption) curtain.append(Object.assign(document.createElement('span'), { className: 'door-curtain__words', textContent: caption }));
  return curtain;
}

/** "Exit, to Tickets" for a page of this site; nothing for an address that isn't one. */
export function captionFor(t, path) {
  const name = t(`pages.${path}`);
  return name === `pages.${path}` ? '' : t('curtainExit.caption', { page: name });
}

/** Should this click drop the curtain? Only an ordinary activation of a link to another page of this site. */
export function isStageDoor(e, a = e.target?.closest?.('a[href]')) {
  if (!(a instanceof HTMLAnchorElement)) return false; // the stage's SVG links are not ways out
  if (e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return false;
  if ((a.target && a.target !== '_self') || a.hasAttribute('download') || a.origin !== location.origin) return false;
  return !(a.pathname === location.pathname && a.search === location.search); // only the #hash changes: same page
}

export function wireCurtainExit({ t, sound }) {
  let curtain = null;
  let timers = [];
  const lift = () => {
    timers.forEach(clearTimeout);
    timers = [];
    curtain?.remove();
    curtain = null;
  };

  document.addEventListener('click', (e) => {
    const a = e.target?.closest?.('a[href]');
    if (!isStageDoor(e, a) || prefersReducedMotion()) return;
    e.preventDefault();
    if (curtain) return; // already falling: one exit is enough
    curtain = velvet(captionFor(t, a.pathname), 'is-falling');
    document.body.append(curtain);
    sound.play('fall');
    const href = a.href;
    timers = [setTimeout(() => location.assign(href), GO_MS), setTimeout(lift, GIVE_UP_MS)];
  });

  // Back or Forward to this page from the browser's memory (bfcache): the show is still on, so the curtain is up.
  window.addEventListener('pageshow', (e) => { if (e.persisted) lift(); });
}
