// Small tools around the show, kept apart from the stage: the motion switch (a pause for everything that moves, as
// WCAG 2.2.2 asks of anything that moves for more than five seconds), sharing tonight's show, the browser tab while
// you're away, and the cues the stage takes from the browser console for whoever opened it to check the status code.

import cues from '../content/console.json';
import { $, showTime } from './stage-kit.js';
import { ticketSvg, saveTicket, seatFor } from './ticket.js';
import { clip } from './text.js';
import { houseToday } from './house.js';
import { signalWord } from './morse.js';
import { wireKeys } from './keys.js';

const root = () => document.documentElement;
const systemStill = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

/** Is everything on the page meant to keep still? (The visitor's switch, or the system setting.) */
export const isStill = () => root().classList.contains('is-still');

/** Sharing is offered only where the browser can share or copy. */
export const canShare = () => Boolean(globalThis.navigator?.share || globalThis.navigator?.clipboard?.writeText);

export function wireTools({ i18n, memory, state, verdict, costume, best, signal, knock, togglePull, setLights, renderStrip }) {
  const t = i18n.t;

  // ---- Pause motion: every animation stops, the Morse tape is printed at once, and the choice is remembered. Where
  // the system already asks for reduced motion, the page is still anyway and the switch isn't needed.
  const motion = $('motion');
  motion.hidden = systemStill();
  motion.setAttribute('aria-pressed', String(isStill()));
  motion.addEventListener('click', () => {
    const still = !isStill();
    root().classList.toggle('is-still', still);
    motion.setAttribute('aria-pressed', String(still));
    memory.set('still', still);
    if (still) signal.settle();
    renderStrip();
  });

  // ---- Share tonight's show. The same address always plays the same show, so the link is the show.
  const shareText = () => (costume.blocked
    ? t('share.plain')
    : t('share.text', { path: clip(verdict.path || location.pathname, 40), costume: t(`costumes.${costume.type}`), word: [...signalWord(best)].join('-') }));
  $('share').addEventListener('click', async () => {
    const status = $('share-status');
    const text = shareText();
    status.textContent = '';
    try {
      if (navigator.share) {
        await navigator.share({ title: document.title, text, url: location.href });
      } else {
        await navigator.clipboard.writeText(`${text} ${location.href}`);
        status.textContent = t('share.copied');
      }
    } catch (e) {
      if (e?.name !== 'AbortError') status.textContent = t('share.failed');
    }
  });

  // ---- Keep your ticket stub: tonight's show at this address, a file to save (src/ticket.js draws it).
  $('stub').addEventListener('click', () => {
    const address = verdict.path || location.pathname;
    const { row, seat } = seatFor(address);
    const locale = { en: 'en-GB', ms: 'ms-MY', hi: 'hi-IN' }[i18n.lang] || 'en-GB';
    const day = new Date().toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' });
    const svg = ticketSvg({
      admit: t('ticket.admit'),
      show: 'THE UNDERSTUDY',
      when: `${t(`stage.${showTime()}`).toUpperCase()} · ${day}`,
      path: costume.blocked ? '/ . . .' : clip(address, 26),
      playedAs: costume.blocked ? '' : t('ticket.playedAs', { costume: t(`costumes.${costume.type}`) }),
      seat: t('ticket.seat', { row, seat }),
      word: signalWord(best),
      site: location.host,
      // Today's house count, once the house manager has answered (src/house.js): this show's number.
      performance: houseToday() ? t('house.performance', { heads: new Intl.NumberFormat(i18n.lang).format(houseToday()) }) : '',
    });
    const slug = address.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').slice(0, 40) || 'show';
    saveTicket(svg, `understudy-ticket-${slug}.svg`);
    $('share-status').textContent = t('ticket.saved');
  });

  // ---- Leaving by any link on the page goes through the stage door: the next real page says so (pages.js).
  document.addEventListener('click', (e) => {
    const a = e.target.closest?.('a[href]');
    if (!a || a.origin !== location.origin || a.hasAttribute('download')) return;
    if (a.pathname === location.pathname && a.search === location.search) return; // the skip link: not leaving
    memory.set('door', { path: clip(verdict.path || location.pathname, 60), at: Date.now() });
  });

  // ---- Leave the tab during the show and its title keeps the broadcast going; come back and it says the show.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && state.open && !state.pulled) document.title = t('titles.away');
    else if (!document.hidden) renderStrip();
  });

  // ---- Cues from the browser console: understudy.help() lists them. Each does what a control on the page does.
  const say = (line) => console.info(`%c${line}`, 'font: 13px/1.45 Georgia, serif; color: #c9a45c');
  globalThis.understudy = Object.freeze({
    help: () => say(cues.help),
    knock: () => (state.open ? say(cues.alreadyOn) : (knock(), say(cues.knock))),
    pull: () => (state.open ? (togglePull(), say(state.pulled ? cues.pulled : cues.restored)) : say(cues.notYet)),
    lights: (house = 100, spot = 60, ghost = 100) => (setLights(house, spot, ghost), say(cues.lights)),
    signal: () => (state.open ? (signal.again(), say(cues.signal)) : say(cues.notYet)),
    exit: () => (say(cues.exit), setTimeout(() => location.assign(best), 700)),
  });

  // ---- The keys: "?" lists them, and K, G, P and C press the buttons above (src/keys.js).
  wireKeys({ t, memory, state, $ });
}
