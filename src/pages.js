// The real pages of the theatre: "Get lost", the try-an-address box, and search.

import { seeded } from './hash.js';
import { ORDINARY_ROLES, SECRET_ROLE_TYPES, STATUS_ROLE_TYPES } from './costume/index.js';
import { noteItems, fetchNotes } from './callboard.js';
import { prepare } from './diagnose.js';
import { within } from './match.js';
import { velvet, captionFor } from './curtain-exit.js';
import { prefersReducedMotion } from './stage-kit.js';

/** Turn whatever someone typed into an address on this site. */
export function addressFrom(input) {
  const cleaned = String(input).trim().replace(/^https?:\/\/[^/]+/i, '').replace(/^\/+/, '');
  return `/${cleaned.split('/').map((part) => encodeURIComponent(part)).join('/')}`;
}

const queryWords = (query) => String(query).toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);

/** Pages whose name, description or synonyms contain every word of the query. */
export function searchPages(query, routes, describe, synonyms) {
  const words = queryWords(query);
  if (!words.length) return routes.map((r) => r.path);
  return routes
    .filter((r) => {
      const hay = [describe(r.path), r.path, ...(synonyms[r.path] || [])].join(' ').toLowerCase();
      return words.every((w) => hay.includes(w));
    })
    .map((r) => r.path);
}

/**
 * When no page matches every word: the pages one of the words names (a page's name or another name for it),
 * or would name without a typo ("tickts" finds Tickets), in route order. The strip's Search link lands here.
 * Words of five letters or more are read as typos, and a four-letter word only when it is the whole query: "shoe"
 * alone is a typo of show and shop, while "lost" in "the lost libretto" is one letter from cast, cost and post.
 */
export function closePages(query, routes, synonyms, candidates) {
  const words = queryWords(query);
  const hits = new Set();
  const named = new Set();
  for (const r of routes) {
    const names = [r.path.slice(1), ...(synonyms[r.path] || [])];
    names.forEach((n) => named.add(n));
    if (words.some((w) => names.includes(w))) hits.add(r.path);
  }
  for (const w of words) {
    // Short words only when they are the whole query: "shoe" alone is a typo; "lost" inside a title is a word.
    if (named.has(w) || w.length < 4 || (w.length === 4 && words.length > 1)) continue;
    const near = within(w, candidates);
    for (const c of near) if (c.dist === near[0].dist) hits.add(c.path);
  }
  return routes.map((r) => r.path).filter((p) => hits.has(p));
}

function markProgramme(i18n, memory, site) {
  const roles = document.querySelectorAll('.roles li');
  const box = document.getElementById('secret-roles');
  if (!roles.length || !box) return;
  const seen = memory.load().seen;
  roles.forEach((li, i) => {
    li.querySelector('.seen-badge')?.remove();
    // An address that plays this role, so the whole repertoire is a click away (and every one of them is a 404).
    li.querySelector('.role-try')?.remove();
    const path = site?.rolePaths?.[i];
    if (path) {
      const tryIt = document.createElement('span');
      tryIt.className = 'role-try';
      const link = Object.assign(document.createElement('a'), { href: path });
      link.append(Object.assign(document.createElement('code'), { textContent: path }));
      tryIt.append(`${i18n.t('stage.tryIt')} `, link);
      li.append(tryIt);
    }
    if (!seen.includes(ORDINARY_ROLES[i])) return;
    const badge = document.createElement('span');
    badge.className = 'seen-badge';
    badge.textContent = `✓ ${i18n.t('stage.seen')}`;
    li.querySelector('.pair__a').append(' ', badge);
  });
  const found = SECRET_ROLE_TYPES.filter((r) => seen.includes(r));
  // The ones not found yet each get a hint: enough to find them, not enough to spoil them. The status codes' riddles
  // come in a list of their own, in number order.
  const missing = SECRET_ROLE_TYPES.filter((r) => !seen.includes(r));
  const groups = [['secret-hints', 'stage.secretHintsTitle', (r) => !STATUS_ROLE_TYPES.includes(r)], ['status-hints', 'stage.statusHintsTitle', (r) => STATUS_ROLE_TYPES.includes(r)]];
  for (const [id, key, keep] of groups) {
    const roles = missing.filter(keep);
    const title = document.getElementById(`${id}-title`);
    title.textContent = i18n.t(key);
    title.hidden = !roles.length;
    document.getElementById(id).replaceChildren(...roles.map((r) => Object.assign(document.createElement('li'), { textContent: i18n.t(`secretHints.${r}`) })));
  }
  document.getElementById('secret-count').textContent = i18n.t('stage.secretCount', { s: found.length, secret: SECRET_ROLE_TYPES.length });
  const list = document.getElementById('secret-list');
  list.replaceChildren(...found.map((r) => {
    const li = document.createElement('li');
    li.textContent = i18n.t(`costumes.${r}`);
    return li;
  }));
  box.hidden = false;
}

// On the home page the understudy peeks through the curtain, blinks and watches the pointer, like on the stage.
// The ambient motion starts once the page has settled, and blinking is two attribute changes, not a running animation.
function liveHero() {
  const hero = document.querySelector('.hero-stage');
  const eyes = document.getElementById('hero-eyes');
  if (!hero || !eyes || document.documentElement.classList.contains('is-still') || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const svg = hero.querySelector('svg');
  const lids = [...eyes.querySelectorAll('ellipse')].map((el) => ({ el, ry: el.getAttribute('ry') }));
  const blink = () => {
    for (const lid of lids) lid.el.setAttribute('ry', String(lid.ry * 0.15));
    setTimeout(() => { for (const lid of lids) lid.el.setAttribute('ry', lid.ry); }, 140);
    setTimeout(blink, 2600 + Math.random() * 4200);
  };
  const start = () => setTimeout(() => {
    hero.classList.add('is-alive');
    blink();
  }, 1500);
  if (document.readyState === 'complete') start();
  else window.addEventListener('load', start, { once: true });
  let frame = 0;
  window.addEventListener('pointermove', (e) => {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      const r = svg.getBoundingClientRect();
      const dx = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (r.width / 2)));
      const dy = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height * 0.53)) / (r.height / 2)));
      eyes.setAttribute('transform', `translate(${dx.toFixed(2)} ${(dy * 2.5).toFixed(2)})`);
    });
  }, { passive: true });
}

// The home page lists the addresses you lost tonight and where each one leads (they live in your browser only; the
// footer's "Forget me" empties them).
function homeLost(i18n, memory) {
  const box = document.getElementById('home-lost');
  if (!box || !memory) return;
  const render = () => {
    const lost = memory.load().lost;
    box.hidden = !lost.length;
    document.getElementById('home-lost-list').replaceChildren(...lost.map((item) => {
      const li = document.createElement('li');
      const link = Object.assign(document.createElement('a'), { href: item.best || '/', textContent: i18n.t(`pages.${item.best || '/'}`) });
      li.append(Object.assign(document.createElement('code'), { textContent: item.path.slice(0, 48) }), ` ${i18n.t('stage.leadsTo')} `, link);
      return li;
    }));
  };
  render();
  i18n.onChange(render);
  document.addEventListener('memory:forgotten', render);
}

// The home page shows the last notes on the call board (the cast's own until visitors pin some).
function homeNotes(i18n) {
  const list = document.getElementById('home-notes');
  if (!list) return;
  let notes = [];
  const render = () => list.replaceChildren(...noteItems(notes.slice(0, 3), i18n.t));
  render();
  i18n.onChange(render);
  fetchNotes().then((got) => {
    if (!got || !got.length) return;
    notes = got;
    render();
  });
}

// Through the stage door, the page opens behind the curtain that fell on the 404, and the curtain rises (not under
// reduced motion: the page is simply there). A browser with cross-document view transitions carries the fallen
// curtain over and raises it itself (curtain.css). Elsewhere it is drawn here, but never over a page already painted:
// red velvet popping up over the page would be a flash, not a curtain. Once it is up it leaves the page altogether.
function curtainUp(i18n) {
  if (prefersReducedMotion() || 'onpagereveal' in window || performance.getEntriesByType?.('paint').length) return;
  const curtain = velvet(captionFor(i18n.t, location.pathname), 'is-rising');
  document.body.append(curtain);
  const gone = () => curtain.remove();
  curtain.addEventListener('animationend', gone, { once: true });
  setTimeout(gone, 1600);
}

// Left the 404 by one of its links? Then you came through the stage door, and the page says so (once).
function arrival(i18n, memory) {
  const from = memory?.load().door;
  if (from) memory.set('door', null);
  const main = document.getElementById('main');
  if (!main || !from || !(Date.now() - from.at < 120_000)) return;
  curtainUp(i18n);
  const line = Object.assign(document.createElement('p'), { className: 'arrival' });
  line.setAttribute('role', 'status');
  const render = () => { line.textContent = i18n.t('stage.arrival', { path: from.path.slice(0, 60) }); };
  render();
  i18n.onChange(render);
  main.prepend(line);
}

export function startPage({ i18n, site, data, memory }) {
  liveHero();
  homeNotes(i18n);
  arrival(i18n, memory);
  homeLost(i18n, memory);
  if (memory) {
    markProgramme(i18n, memory, site);
    i18n.onChange(() => markProgramme(i18n, memory, site));
    document.addEventListener('memory:forgotten', () => markProgramme(i18n, memory, site));
  }
  const getLost = document.getElementById('get-lost');
  if (getLost) {
    getLost.addEventListener('click', (e) => {
      e.preventDefault();
      const rng = seeded(String(Date.now()));
      location.href = `/${rng.pick(site.getLostWords)}`;
    });
  }

  const tryForm = document.getElementById('try');
  if (tryForm) {
    tryForm.addEventListener('submit', (e) => {
      const value = document.getElementById('try-q').value;
      if (!value.trim()) return;
      e.preventDefault();
      location.href = addressFrom(value);
    });
  }

  const results = document.getElementById('results');
  if (results) {
    const q = new URLSearchParams(location.search).get('q') || '';
    const input = document.getElementById('search-q');
    input.value = q;
    const render = () => {
      const describe = (p) => `${i18n.t(`pages.${p}`)} ${i18n.t(`searchPage.descriptions.${p}`)}`;
      const found = searchPages(q, data.routes, describe, data.synonyms);
      const close = q && !found.length ? closePages(q, data.routes, data.synonyms, prepare(data).candidates) : [];
      const title = document.getElementById('results-title');
      title.removeAttribute('data-i18n');
      if (!q) title.textContent = i18n.t('searchPage.all');
      else if (found.length) title.textContent = i18n.t('searchPage.results', { q });
      else if (close.length) title.textContent = i18n.t('searchPage.close', { q });
      else title.textContent = i18n.t('searchPage.none', { q });
      const show = new Set(found.length ? found : close.length ? close : data.routes.map((r) => r.path));
      for (const li of results.children) li.hidden = !show.has(li.dataset.path);
    };
    render();
    i18n.onChange(render);
  }
}
