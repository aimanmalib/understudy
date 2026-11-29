// The 404 page: reads the address, fills in the honest strip (what went wrong, the way out), dresses the
// understudy, and runs the little show: three knocks, the curtain, the costume, the exit.
// Everything the visitor needs is in the strip before any of this runs; the show is extra.

import { diagnose, prepare } from './diagnose.js';
import { pickCostume, costumeLine, ORDINARY_ROLES, SECRET_ROLE_TYPES } from './costume/index.js';
import { costumeArt, boardPath } from './costume/art.js';
import { clip, slugWords } from './text.js';
import { createCallboard } from './callboard.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const $ = (id) => document.getElementById(id);
const prefersReducedMotion = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
const LINE_GAP_MS = 750;
const wide = () => globalThis.matchMedia?.('(min-width: 901px)').matches ?? true;
const touch = () => globalThis.matchMedia?.('(pointer: coarse)').matches ?? false;
const KNOCK_GAP_MS = 520;
const RELIGHT_MS = 2400; // the ghost light never stays off for long: someone always switches it back on
/** Which performance it is, by the visitor's own clock. */
function showTime(hour = new Date().getHours()) {
  if (hour < 5) return 'late';
  if (hour < 12) return 'rehearsal';
  if (hour < 17) return 'matinee';
  return 'tonight';
}

function drawShapes(group, shapes) {
  group.replaceChildren();
  for (const s of shapes) {
    const node = document.createElementNS(SVG_NS, s.tag);
    for (const [k, v] of Object.entries(s.attrs)) if (v !== undefined && v !== null) node.setAttribute(k, String(v));
    if (s.text !== undefined) node.textContent = s.text;
    group.appendChild(node);
  }
}

// While the understudy is on air, the browser tab says so: a red recording dot for the icon.
const ON_AIR_ICON = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Ccircle cx='16' cy='16' r='14' fill='%23ff5c61'/%3E%3Ccircle cx='16' cy='16' r='6' fill='%23fff6f2'/%3E%3C/svg%3E";
function onAirIcon(live) {
  const icon = document.querySelector('link[rel="icon"][type="image/svg+xml"]');
  if (!icon) return;
  icon.dataset.offAir ??= icon.getAttribute('href');
  icon.setAttribute('href', live ? ON_AIR_ICON : icon.dataset.offAir);
}

// Squeeze a line on the easel only when it is wider than the board in the font this browser actually has. Takes
// [element, max width] pairs: every width is read first, then written, so the page is laid out once, not per line.
function fitOnBoard(pairs) {
  const widths = pairs.map(([el]) => {
    try { return el.getComputedTextLength(); } catch { return 0; }
  });
  pairs.forEach(([el, max], i) => {
    if (widths[i] <= max) return;
    el.setAttribute('textLength', String(max));
    el.setAttribute('lengthAdjust', 'spacingAndGlyphs');
  });
}

export function startStage({ i18n, memory, sound, data, site }) {
  const ctx = prepare(data);
  const offline = globalThis.navigator?.onLine === false;
  const verdict = diagnose(location.pathname, ctx);
  const costume = pickCostume(verdict, { offline });
  const visit = memory.recordVisit(verdict.path || location.pathname, verdict.best);
  const best = verdict.best || '/';
  const stage = $('stage');
  const state = { knocks: 0, open: visit > 1, pulled: false, revealed: 0, events: [] };
  const t = i18n.t;
  const board = createCallboard({ i18n, $ });

  const pageName = (p) => t(`pages.${p}`);
  const pageRef = (p) => t('pageRef', { name: pageName(p), path: p });

  function whyText() {
    if (offline) return t('why.offline');
    if (verdict.blocked) return t('why.blockedWord');
    const info = { ...verdict.info, page: verdict.best ? pageRef(verdict.best) : '' };
    if (verdict.kind === 'typo') {
      let text = t(`why.typo.${info.edit}`, info);
      const slug = verdict.best ? verdict.best.slice(1) : '';
      if (info.target && info.target !== slug && verdict.best) text += ` ${t('why.aliasNote', { target: info.target, page: pageRef(verdict.best) })}`;
      return text;
    }
    return t(`why.${verdict.kind}`, info);
  }

  // ---- The honest strip: works on its own, first thing in the page.
  function renderStrip() {
    const shown = clip(verdict.path || location.pathname, 90);
    $('asked-path').textContent = shown;
    // Followed a link from another site? Then the link is out of date, not the visitor: say where it was.
    let from = '';
    try {
      const ref = document.referrer ? new URL(document.referrer) : null;
      if (ref && ref.origin !== location.origin && /^https?:$/.test(ref.protocol)) from = t('strip.fromLink', { host: clip(ref.hostname, 40) });
    } catch { from = ''; }
    $('asked-from').textContent = from ? ` ${from}` : '';
    $('why').textContent = whyText();
    const exitBest = $('exit-best');
    if (verdict.best && verdict.best !== '/') {
      exitBest.hidden = false;
      exitBest.href = verdict.best;
      exitBest.textContent = t('strip.goTo', { page: pageName(verdict.best) });
    } else {
      exitBest.hidden = true;
    }
    $('back').hidden = !(history.length > 1);
    const words = verdict.segments.flatMap((seg) => slugWords(seg)).filter((w) => /^[a-z]{2,}$/i.test(w)).slice(0, 3).join(' ');
    $('exit-search').href = words && !verdict.blocked && verdict.kind !== 'bot' ? `/search?q=${encodeURIComponent(words)}` : '/search';
    const title = t('titles.404path', { path: clip(shown, 40) });
    const live = state.open && !state.pulled;
    document.title = live ? t('titles.onAir', { title }) : title;
    onAirIcon(live);
    const sign = $('exit-sign');
    sign.href = best;
    $('exit-sign-to').textContent = `→ ${pageName(best)}`;
    const label = (costume.secret ? t('stage.secretRole') : t(`stage.${showTime()}`)).toUpperCase();
    const by = [costume.blocked ? t('stage.performedBy') : t('stage.easelBy1'), costume.blocked ? '' : t('stage.easelBy2', { costume: t(`costumes.${costume.type}`) })];
    const lines = [['easel-tonight', label, 112], ['easel-by', by[0], 118], ['easel-by2', by[1], 118]];
    for (const [id, text] of lines) {
      $(id).textContent = text;
      $(id).removeAttribute('textLength');
    }
    fitOnBoard(lines.map(([id, , max]) => [$(id), max]));
    $('easel-path').textContent = verdict.blocked ? '/ . . .' : clip(shown, 15);
    $('corner-text').textContent = costume.blocked ? '…' : clip(costume.type === 'breadcrumb' ? costume.crumbs.join(' › ') : costume.title, 16);
    $('knock-label').textContent = t('stage.knock');
    $('knock').setAttribute('aria-disabled', String(state.knocks > 0));
    $('pull').textContent = state.pulled ? t('stage.putBack') : t(touch() ? 'stage.pullTouch' : 'stage.pull');
    $('sound-label').textContent = sound.on ? t('strip.soundOn') : t('strip.soundOff');
  }

  // ---- The repertoire: which roles this visitor has seen, out of all of them (secret ones counted apart).
  function showRepertoire({ mark = true } = {}) {
    const seen = !mark || costume.blocked || costume.type === 'offline' ? memory.load().seen : memory.markSeen(costume.type);
    const all = [...ORDINARY_ROLES, ...SECRET_ROLE_TYPES];
    const n = all.filter((r) => seen.includes(r)).length;
    const s = SECRET_ROLE_TYPES.filter((r) => seen.includes(r)).length;
    $('repertoire-text').textContent = `${t('stage.repertoire', { n, total: all.length })} (${t('stage.repertoireSecret', { s, secret: SECRET_ROLE_TYPES.length })}).`;
    $('repertoire-link').textContent = t('stage.repertoireLink');
    $('lost-again').textContent = t('stage.lostAgain');
    $('repertoire').hidden = false;
  }

  // ---- The prompt book: the script as text. Screen readers hear new lines through the announcer.
  function model() {
    const who = t('script.who');
    const lines = [['act', t('script.act')], ['dir', t('script.dark')]];
    if (offline) lines.push(['dir', t('script.offline')]);
    if (visit === 1) {
      for (let k = 1; k <= state.knocks; k += 1) lines.push(['dir', t(`script.knock${k}`)]);
    } else {
      const v = Math.min(visit, 5);
      lines.push(['dir', t(`script.visit${v}Dir`)], ['say', t('script.who'), t(`script.visit${v}Say`, { n: visit })]);
    }
    if (!state.open) return lines;
    if (costume.blocked) {
      lines.push(['dir', t('script.blocked')]);
    } else {
      lines.push(['dir', t('script.enter', { costume: t(`costumes.${costume.type}`) })]);
      if (costume.secret) lines.push(['dir', t('script.secret')]);
      lines.push(['say', who, costumeLine(costume, i18n.lines, visit), 'costume']);
    }
    lines.push(['whisper', who, t('script.whisper'), whyText()]);
    lines.push(['exit', t('script.exit', { page: pageName(best) }), best, t('script.points')]);
    for (const e of state.events) {
      if (e === 'pulled') lines.push(['dir', t('script.pulled')], ['say', who, t('script.pulledLine')]);
      if (e === 'restored') lines.push(['dir', t('script.restored')]);
      if (e === 'lights') lines.push(['dir', t('script.lightsOut')], ['say', who, t('script.lightsLine')]);
      if (e === 'house') lines.push(['dir', t('script.houseUp')], ['say', who, t('script.houseLine')]);
      if (e === 'returned') lines.push(['dir', t('script.returnedDir')], ['say', who, t('script.returnedLine')]);
      if (e === 'boo') lines.push(['dir', t('script.booDir')], ['say', who, t('script.booLine')]);
      if (e === 'moon') lines.push(['dir', t('script.moonDir')], ['say', who, t('script.moonLine')]);
      if (e === 'idle') lines.push(['dir', t('script.idleDir')], ['say', who, t('script.idleLine')]);
    }
    return lines;
  }

  function lineNode([kind, a, b, c]) {
    const li = document.createElement('li');
    li.className = `line line--${kind}${kind === 'say' && c === 'costume' ? ' line--costume' : ''}`;
    if (kind === 'say' || kind === 'whisper') {
      const name = document.createElement('span');
      name.className = 'line__who';
      name.textContent = a;
      li.append(name, ' ');
      if (kind === 'whisper') {
        const how = document.createElement('span');
        how.className = 'line__how';
        how.textContent = b;
        li.append(how, ' ');
      }
      const words = document.createElement('span');
      words.className = 'line__words';
      words.textContent = kind === 'whisper' ? c : b;
      li.append(words);
    } else if (kind === 'exit') {
      const how = document.createElement('span');
      how.className = 'line__how line__how--block';
      how.textContent = c;
      li.append(how);
      const link = document.createElement('a');
      link.href = b;
      link.className = 'line__exit';
      link.textContent = a;
      li.append(link);
    } else {
      li.textContent = a;
    }
    return li;
  }

  function lineText([kind, a, b, c]) {
    if (kind === 'whisper') return `${a}, ${b}: ${c}`;
    if (kind === 'exit') return `${c} ${a}`;
    if (kind === 'say') return `${a}: ${b}`;
    return a;
  }

  function renderScript({ announce = true } = {}) {
    const lines = model();
    const list = $('script');
    const shown = Math.min(state.revealed, lines.length);
    const before = list.children.length;
    list.replaceChildren(...lines.slice(0, shown).map(lineNode));
    // Surtitles show what the understudy says; the plain explanation is already in the strip above the stage.
    const spoken = lines.slice(0, shown).filter(([kind]) => kind === 'say').pop();
    $('surtitle').textContent = spoken ? spoken[2] : '';
    if (announce && shown > before) {
      const fresh = lines.slice(before, shown);
      for (let i = before; i < shown; i += 1) list.children[i].classList.add('line--new');
      $('announcer').textContent = fresh.map(lineText).join(' ');
      setTimeout(bookCue, 700);
      // On air: with sound on, the understudy's lines go out in a voice (queued, one after another).
      for (const [kind, , b, c] of fresh) {
        if (kind === 'say') sound.say(b, i18n.lang);
        if (kind === 'whisper') sound.say(c, i18n.lang);
      }
      // Side by side, the prompt book scrolls on its own: follow the newest line, but never past the line that
      // matters. During the show that is the costume's line (the joke); after it, the first line of each new beat.
      const book = list.closest('.book__page');
      if (book && wide()) {
        const top = (el) => el.getBoundingClientRect().top - book.getBoundingClientRect().top + book.scrollTop;
        const newest = list.children[shown - 1];
        const first = top(list.children[0]);
        // Whole ruled lines only (every line of the script is 28px), so nothing is cut in half at the top; rounded up,
        // so the newest line clears the "more below" cue at the foot once the show is on.
        const snap = (y) => (y > first ? first + Math.ceil((y - first) / 28) * 28 : y > first / 2 ? first : 0);
        let target = snap(top(newest) + newest.offsetHeight + (state.open ? 64 : 16) - book.clientHeight);
        const anchor = state.events.length ? list.children[before] : list.querySelector('.line--costume');
        if (anchor) target = Math.min(target, top(anchor));
        book.scrollTo({ top: Math.max(0, target), behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
      }
    }
  }

  function bookCue() {
    const page = document.querySelector('.book__page');
    const more = $('book-more');
    if (!page || !more) return;
    const below = page.scrollHeight - page.scrollTop - page.clientHeight > 40;
    more.hidden = !(state.open && wide() && below);
  }

  function revealAll(step = LINE_GAP_MS) {
    const total = model().length;
    if (prefersReducedMotion() || step === 0) {
      state.revealed = total;
      renderScript();
      return;
    }
    const tick = () => {
      if (state.revealed >= model().length) return;
      state.revealed += 1;
      renderScript();
      setTimeout(tick, step);
    };
    tick();
  }

  // ---- The stage picture.
  function lostFlats() {
    const group = $('lost-flats');
    group.replaceChildren();
    if (visit < 5) return;
    const here = verdict.path || location.pathname;
    const others = memory.load().lost.filter((item) => item.path !== here).slice(0, 2);
    const spots = [[92, 386, -4], [176, 392, 3]];
    others.forEach((item, i) => {
      const [x, y, angle] = spots[i];
      const g = document.createElementNS(SVG_NS, 'g');
      g.setAttribute('transform', `translate(${x} ${y}) rotate(${angle} 36 26)`);
      const shapes = [
        { tag: 'rect', attrs: { width: 72, height: 54, fill: '#c9a46c', stroke: '#8a6a3e', 'stroke-width': 1.5 } },
        { tag: 'rect', attrs: { x: 22, y: -5, width: 28, height: 9, fill: '#eee6cf', opacity: 0.8 } },
        { tag: 'text', attrs: { x: 36, y: 31, 'text-anchor': 'middle', 'font-size': 9.5, fill: '#25314d', class: 'mk' }, text: clip(item.path, 12) },
      ];
      drawShapes(g, shapes);
      group.append(g);
    });
  }

  // The costume behind a closed curtain can wait until the browser is idle; it is drawn at once if the curtain is up.
  let dressed = false;
  function dressSoon() {
    if (dressed) return;
    const go = () => { if (!dressed) dress(); };
    if (globalThis.requestIdleCallback) requestIdleCallback(go, { timeout: 1200 });
    else setTimeout(go, 300);
  }

  function dress() {
    dressed = true;
    $('flat-board').setAttribute('d', boardPath(costume.seed, visit >= 3));
    drawShapes($('costume-art'), costumeArt(costume));
    stage.classList.toggle('is-torn', visit >= 3);
    stage.classList.toggle('is-secret', Boolean(costume.secret));
    stage.classList.toggle('is-house-up', visit >= 5);
    lostFlats();
  }

  function showStageControls() {
    $('knock').hidden = true;
    $('knock-hint').hidden = true;
    $('tonight').hidden = true;
    $('pull').hidden = costume.blocked;
    $('desk').hidden = false;
    stage.parentElement.classList.add('is-live');
    board.show();
    setTimeout(bookCue, 300);
  }

  function openCurtain() {
    if (!dressed) dress();
    const hadFocus = state.knockHadFocus || document.activeElement === $('knock');
    state.open = true;
    // Nobody performs in the dark: if the ghost light was switched off before the knock, it comes back on now.
    if (stage.classList.contains('is-dark')) {
      $('fader-ghost').value = '100';
      applyLights();
    }
    stage.classList.add('is-open');
    sound.play('curtain');
    showStageControls();
    showRepertoire();
    // The knock button disappears; hand keyboard focus to the next thing to do instead of dropping it.
    if (hadFocus) ($('pull').hidden ? $('fader-house') : $('pull')).focus({ preventScroll: true });
    const r = stage.getBoundingClientRect();
    if (r.top < 0 || r.bottom > innerHeight) stage.scrollIntoView({ block: 'nearest', behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    revealAll();
    setTimeout(renderStrip, prefersReducedMotion() ? 0 : 1100);
  }

  function knockOnce() {
    state.knocks += 1;
    sound.play('knock');
    stage.classList.remove('is-knocked');
    void stage.getBoundingClientRect();
    stage.classList.add('is-knocked');
    document.querySelectorAll('.knocks i').forEach((dot, i) => dot.classList.toggle('on', i < state.knocks));
    state.revealed = model().length;
    renderScript();
    renderStrip();
  }

  // One press, three knocks: the ritual plays itself, so nobody has to click three times to reach the show.
  function knock() {
    if (state.knocks > 0 || state.open) return;
    state.knockHadFocus = document.activeElement === $('knock');
    hidePsst();
    const gap = prefersReducedMotion() ? 0 : KNOCK_GAP_MS;
    knockOnce();
    setTimeout(knockOnce, gap);
    setTimeout(() => {
      knockOnce();
      setTimeout(openCurtain, prefersReducedMotion() ? 0 : 450);
    }, gap * 2);
  }

  function togglePull() {
    if (!state.open || costume.blocked) return;
    state.pulled = !state.pulled;
    state.events.push(state.pulled ? 'pulled' : 'restored');
    stage.classList.toggle('is-pulled', state.pulled);
    sound.play(state.pulled ? 'fall' : 'rustle');
    state.revealed = model().length;
    renderScript();
    renderStrip();
  }

  function curtainCall() {
    const remembered = memory.load().lost;
    const list = $('curtain-call-list');
    list.replaceChildren();
    for (const item of remembered) {
      const li = document.createElement('li');
      const code = document.createElement('code');
      code.textContent = clip(item.path, 48);
      const link = document.createElement('a');
      link.href = item.best;
      link.textContent = pageName(item.best) ?? item.best;
      li.append(code, ` ${t('stage.leadsTo')} `, link);
      list.append(li);
    }
    $('curtain-call').hidden = false;
  }

  // ---- Small life on stage: eyes follow the pointer and blink (through the curtain seam before the show).
  function liven() {
    const svg = stage.querySelector('svg');
    const eyes = [...stage.querySelectorAll('.ghost__eye, .peek__eye')].map((el) => ({
      el,
      ry: el.getAttribute('ry'),
      reach: el.classList.contains('peek__eye') ? 1.2 : 4,
    }));
    if (prefersReducedMotion() || !svg || !eyes.length) return;
    let frame = 0;
    window.addEventListener('pointermove', (e) => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const r = svg.getBoundingClientRect();
        const dx = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width * 0.53)) / (r.width / 2)));
        const dy = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height * 0.35)) / (r.height / 2)));
        for (const eye of eyes) eye.el.setAttribute('transform', `translate(${(dx * eye.reach).toFixed(1)} ${(dy * eye.reach * 0.75).toFixed(1)})`);
      });
    }, { passive: true });
    const blink = () => {
      for (const eye of eyes) eye.el.setAttribute('ry', String(eye.ry * 0.15));
      setTimeout(() => { for (const eye of eyes) eye.el.setAttribute('ry', eye.ry); }, 140);
      setTimeout(blink, 2600 + Math.random() * 4200);
    };
    setTimeout(blink, 2000);
  }

  // The lighting desk. Three faders; the superstition says never take the ghost light to zero. Someone always does.
  function remember(event) {
    if (state.events.includes(event) || !state.open) return;
    state.events.push(event);
    state.revealed = model().length;
    renderScript();
  }

  function applyLights() {
    const house = Number($('fader-house').value) / 100;
    const spot = Number($('fader-spot').value) / 100;
    const ghost = Number($('fader-ghost').value) / 100;
    stage.style.setProperty('--house', String(house));
    stage.style.setProperty('--spot', String(spot));
    stage.style.setProperty('--ghost', String(ghost));
    const dark = ghost < 0.05;
    if (dark !== stage.classList.contains('is-dark')) {
      stage.classList.toggle('is-dark', dark);
      if (dark) {
        sound.play('fall');
        remember('lights');
        // "(The light comes back on.)" The script says so, and the stage keeps its word.
        clearTimeout(state.relight);
        state.relight = setTimeout(() => {
          if (Number($('fader-ghost').value) >= 5) return;
          $('fader-ghost').value = '100';
          applyLights();
        }, RELIGHT_MS);
      }
    }
    if (house >= 0.6) remember('house');
  }

  function lightsOut() {
    const fader = $('fader-ghost');
    fader.value = Number(fader.value) < 5 ? '100' : '0';
    applyLights();
  }

  // ---- Before the show: a whisper through the curtain seam. The understudy already knows which page you wanted.
  // Decoration only (aria-hidden): the same invitation is the knock button and its hint in the prompt book.
  let psstTimer = 0;
  function psstText() {
    return costume.blocked ? t('stage.psstAny') : t('stage.psst', { path: clip(verdict.path || location.pathname, 22) });
  }
  function showPsst() {
    if (state.open || state.knocks > 0) return;
    const bubble = document.createElement('p');
    bubble.className = 'psst';
    bubble.id = 'psst';
    bubble.setAttribute('aria-hidden', 'true');
    bubble.textContent = psstText();
    stage.parentElement.append(bubble);
  }
  function hidePsst() {
    clearTimeout(psstTimer);
    $('psst')?.remove();
  }

  // ---- Wire up.
  if (state.open) dress();
  else dressSoon();
  liven();
  if (!state.open) {
    const later = () => { psstTimer = setTimeout(showPsst, 1200); };
    if (document.readyState === 'complete') later();
    else window.addEventListener('load', later, { once: true });
  }
  window.addEventListener('pagehide', () => sound.quiet());
  // Leave the tab and come back after the show: the understudy is caught rehearsing someone else's page. Once.
  let hiddenAt = 0;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { hiddenAt = Date.now(); return; }
    if (hiddenAt && Date.now() - hiddenAt > 2500 && state.revealed >= model().length) remember('returned');
  });
  // Side by side, the book scrolls on its own; a cue at its foot says the lighting desk and the call board are below.
  const bookPage = document.querySelector('.book__page');
  bookPage.addEventListener('scroll', bookCue, { passive: true });
  window.addEventListener('resize', bookCue, { passive: true });
  $('book-more').addEventListener('click', () => $('desk').scrollIntoView({ block: 'start', behavior: prefersReducedMotion() ? 'auto' : 'smooth' }));

  // Secrets for the curious (the brief: "a key, a code, a click"). A code: type "boo" during the show.
  let typed = '';
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1 || /^(input|textarea|select)$/i.test(e.target?.tagName || '')) return;
    typed = (typed + e.key.toLowerCase()).slice(-3);
    if (typed !== 'boo' || !state.open) return;
    stage.classList.remove('is-booed');
    void stage.getBoundingClientRect();
    stage.classList.add('is-booed');
    setTimeout(() => stage.classList.remove('is-booed'), 700);
    remember('boo');
  });
  // Nobody moves for 40 seconds after the show: the understudy points at the exit again, gently. Once.
  let idleTimer = 0;
  const restartIdle = () => {
    clearTimeout(idleTimer);
    if (!state.events.includes('idle')) idleTimer = setTimeout(() => { if (state.open && !document.hidden) remember('idle'); }, 40_000);
  };
  for (const type of ['pointermove', 'pointerdown', 'keydown', 'scroll', 'touchstart']) window.addEventListener(type, restartIdle, { passive: true });
  restartIdle();
  // A click: the moon hanging backstage is cardboard too.
  $('moon-body').addEventListener('click', () => {
    if (!state.open || $('moon-body').classList.contains('is-fallen')) return;
    $('moon-body').classList.add('is-fallen');
    sound.play('fall');
    remember('moon');
  });
  // "Get lost again": another missing address, another costume.
  $('lost-again').addEventListener('click', (e) => {
    const words = (site?.getLostWords || []).filter((w) => `/${w}` !== location.pathname);
    if (!words.length) return;
    e.preventDefault();
    location.href = `/${words[Math.floor(Math.random() * words.length)]}`;
  });
  // Ambient motion (the drifting dust, the flickering bulb) starts with the visitor's first move after the page has
  // settled: nothing repaints the stage every frame while it loads, or while nobody is there to see it.
  const alive = () => stage.classList.add('is-alive');
  const wake = ['pointermove', 'pointerdown', 'keydown', 'touchstart', 'wheel', 'scroll'];
  const awaitVisitor = () => {
    const go = () => {
      for (const type of wake) window.removeEventListener(type, go, { capture: true });
      alive();
    };
    for (const type of wake) window.addEventListener(type, go, { capture: true, passive: true });
  };
  if (document.readyState === 'complete') setTimeout(awaitVisitor, 1500);
  else window.addEventListener('load', () => setTimeout(awaitVisitor, 1500), { once: true });
  renderStrip();
  if (state.open) {
    stage.classList.add('is-open', 'is-instant');
    showStageControls();
    showRepertoire();
    state.revealed = 2;
    renderScript({ announce: false });
    revealAll(prefersReducedMotion() ? 0 : 450);
  } else {
    state.revealed = model().length;
    renderScript({ announce: false });
  }
  if (visit === 4) $('marker').hidden = false;
  if (visit >= 5) curtainCall();

  $('knock').addEventListener('click', knock);
  $('pull').addEventListener('click', togglePull);
  $('back').addEventListener('click', () => history.back());
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && state.open && !state.pulled) togglePull();
  });
  // Pointer shortcuts on the picture; every one of them also has a real button in the prompt book.
  $('ghostlight').addEventListener('click', lightsOut);
  for (const id of ['fader-house', 'fader-spot', 'fader-ghost']) $(id).addEventListener('input', applyLights);
  applyLights();
  for (const id of ['curtain', 'peek']) $(id).addEventListener('click', () => { if (!state.open) knock(); });
  $('sound').addEventListener('click', async () => {
    const on = await sound.setOn(!sound.on);
    $('sound').setAttribute('aria-pressed', String(on));
    renderStrip();
    if (on && visit >= 5) sound.play('applause');
  });
  // "Forget me" empties the memory: the repertoire count starts again from nothing, without a reload.
  document.addEventListener('memory:forgotten', () => {
    if (state.open) showRepertoire({ mark: false });
  });
  i18n.onChange(() => {
    board.render();
    if ($('psst')) $('psst').textContent = psstText();
    if (state.open) showRepertoire({ mark: false });
    renderStrip();
    dress();
    renderScript({ announce: false });
    if (visit >= 5) curtainCall();
  });
}
