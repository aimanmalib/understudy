// The 404 page: reads the address, fills in the honest strip (what went wrong, the way out), dresses the
// understudy, and runs the little show: three knocks, the curtain, the costume, the exit.
// Everything the visitor needs is in the strip before any of this runs; the show is extra.
// The script lives in prompt-book.js, the small things around the show in stage-extras.js, shared tools in stage-kit.js.

import { diagnose, prepare } from './diagnose.js';
import { pickCostume, ORDINARY_ROLES, SECRET_ROLE_TYPES } from './costume/index.js';
import { costumeArt, boardPath } from './costume/art.js';
import { clip, slugWords } from './text.js';
import { createCallboard } from './callboard.js';
import { createPromptBook } from './prompt-book.js';
import { createSignal } from './signal.js';
import { wireTools, canShare } from './stage-tools.js';
import { wirePlays, showPlays } from './plays.js';
import { wireExtras } from './stage-extras.js';
import { typing } from './keys.js';
import { $, prefersReducedMotion, touch, KNOCK_GAP_MS, RELIGHT_MS, LINE_GAP_MS, SIGNAL_AFTER_MS, NOTE_AFTER_MS, showTime, drawShapes, svgGroup, onAirIcon, fitOnBoard } from './stage-kit.js';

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
  const link = (p) => Object.assign(document.createElement('a'), { href: p, textContent: pageName(p) });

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
    // The page's own two endpoints (/api/notes, /api/house) exist, so "/api" gets a truer line than "this site has no api".
    if (verdict.kind === 'absent' && String(info.seg).toLowerCase() === 'api') return t('why.absentApi', info);
    return t(`why.${verdict.kind}`, info.code ? { ...info, meaning: t(`why.codes.${info.code}`) } : info);
  }

  const book = createPromptBook({ i18n, state, costume, visit, offline, best, pageName, whyText, sound, noteText: () => board.newestText() });
  const { model, renderScript, revealAll, bookCue } = book;
  const signal = createSignal({ stage, best, sound });

  // A moment after the last line of the show, the ghost light starts sending the way out in Morse, and the script
  // says so. `step` is the gap between lines while the rest of the show is still being revealed.
  function signalAfterShow(step) {
    const left = Math.max(0, model().length - state.revealed);
    setTimeout(() => {
      if (!state.open) return;
      remember('signal');
      signal.start();
      // From the second visit, the call board joins the show: a note left by someone lost here before.
      if (visit >= 2) setTimeout(() => { remember('note'); dropNote(); }, NOTE_AFTER_MS);
    }, (prefersReducedMotion() ? 0 : left * step) + SIGNAL_AFTER_MS);
  }

  // A phone draws Home first and the closest page beside it, so the row doesn't jump when the script finds that page;
  // the page goes after Home in the document too, so Tab and a screen reader meet the exits in the order they are
  // drawn (WCAG 2.4.3). A wider strip draws it first. A hidden one waits before Home, where the phone rules expect it.
  const narrow = matchMedia('(max-width: 560px)');
  function placeBest() {
    const exitBest = $('exit-best');
    const home = exitBest.parentElement.querySelector('.exit--home');
    const after = narrow.matches && !exitBest.hidden;
    if (!home || (exitBest.previousElementSibling === home) === after) return;
    const focused = document.activeElement === exitBest;
    home[after ? 'after' : 'before'](exitBest);
    if (focused) exitBest.focus({ preventScroll: true });
  }
  narrow.addEventListener('change', placeBest);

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
    // A typo that could be more than one page: the others that are just as close, after the explanation, each with
    // the word it is close to and why, in plain words: Tickets (“shop”, one letter off).
    const others = verdict.blocked ? [] : verdict.also;
    if (others.length) {
      const also = Object.assign(document.createElement('span'), { id: 'also', className: 'strip__also' });
      also.append(t('strip.also'), ...others.flatMap((o, i) => [i ? ' · ' : ' ', link(o.path), ` (${t(`curtainExit.why.${o.reason}`, { word: o.word })})`]));
      $('why').append(' ', also);
    }
    const exitBest = $('exit-best');
    if (verdict.best && verdict.best !== '/') {
      exitBest.hidden = false;
      exitBest.href = verdict.best;
      exitBest.textContent = t('strip.goTo', { page: pageName(verdict.best) });
    } else {
      exitBest.hidden = true;
    }
    placeBest();
    $('back').hidden = !(history.length > 1);
    const words = verdict.segments.flatMap((seg) => slugWords(seg)).filter((w) => /^[a-z]{2,}$/i.test(w)).slice(0, 3).join(' ');
    $('exit-search').href = words && !verdict.blocked && verdict.kind !== 'bot' ? `/search?q=${encodeURIComponent(words)}` : '/search';
    const title = t('titles.404path', { path: clip(shown, 40) });
    const live = state.open && !state.pulled;
    document.title = live ? (document.hidden ? t('titles.away') : t('titles.onAir', { title })) : title;
    onAirIcon(live);
    $('exit-sign').href = best;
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
      const g = svgGroup();
      g.setAttribute('transform', `translate(${x} ${y}) rotate(${angle} 36 26)`);
      drawShapes(g, [
        { tag: 'rect', attrs: { width: 72, height: 54, fill: '#c9a46c', stroke: '#8a6a3e', 'stroke-width': 1.5 } },
        { tag: 'rect', attrs: { x: 22, y: -5, width: 28, height: 9, fill: '#eee6cf', opacity: 0.8 } },
        { tag: 'text', attrs: { x: 36, y: 31, 'text-anchor': 'middle', 'font-size': 9.5, fill: '#25314d', class: 'mk' }, text: clip(item.path, 12) },
      ]);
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
    $('share-wrap').hidden = false;
    $('souvenirs-title').hidden = false;
    $('share').hidden = !canShare();
    stage.parentElement.classList.add('is-live');
    board.show();
    stage.dispatchEvent(new CustomEvent('show:open'));
    showPlays($('plays'));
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
    signalAfterShow(LINE_GAP_MS);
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
    extras.hidePsst();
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
    const list = $('curtain-call-list');
    list.replaceChildren();
    for (const item of memory.load().lost) {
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
    const look = (x, y) => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const r = svg.getBoundingClientRect();
        const dx = Math.max(-1, Math.min(1, (x - (r.left + r.width * 0.53)) / (r.width / 2)));
        const dy = Math.max(-1, Math.min(1, (y - (r.top + r.height * 0.35)) / (r.height / 2)));
        for (const eye of eyes) eye.el.setAttribute('transform', `translate(${(dx * eye.reach).toFixed(1)} ${(dy * eye.reach * 0.75).toFixed(1)})`);
      });
    };
    window.addEventListener('pointermove', (e) => look(e.clientX, e.clientY), { passive: true });
    // Keyboard visitors are watched too: the eyes follow whatever has focus.
    document.addEventListener('focusin', (e) => { const r = e.target.getBoundingClientRect?.(); if (r) look(r.left + r.width / 2, r.top + r.height / 2); });
    const blink = () => {
      if (prefersReducedMotion()) { setTimeout(blink, 2600); return; } // "Pause motion" pressed since: no blinking
      for (const eye of eyes) eye.el.setAttribute('ry', String(eye.ry * 0.15));
      setTimeout(() => { for (const eye of eyes) eye.el.setAttribute('ry', eye.ry); }, 140);
      setTimeout(blink, 2600 + Math.random() * 4200);
    };
    setTimeout(blink, 2000);
  }

  // The note from the call board, on the stage itself: a slip of paper that drifts down beside the understudy.
  function dropNote() {
    if (!state.open || $('stage-note')) return;
    const slip = Object.assign(document.createElement('p'), { id: 'stage-note', className: 'stage-note', textContent: board.newestText() });
    slip.setAttribute('aria-hidden', 'true'); // the script says it in words
    stage.append(slip);
  }

  // A beat after the show (the lights, the house, a secret) goes into the script once, read out like the rest.
  function remember(event) {
    if (state.events.includes(event) || !state.open) return;
    state.events.push(event);
    state.revealed = model().length;
    renderScript();
  }

  // ---- The lighting desk. Three faders; the superstition says never take the ghost light to zero. Someone always does.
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

  // ---- Wire up.
  if (state.open) dress();
  else dressSoon();
  liven();
  const extras = wireExtras({ i18n, state, stage, costume, verdict, sound, site, remember, model, bookCue, knock, signal });
  const setLights = (...levels) => {
    ['fader-house', 'fader-spot', 'fader-ghost'].forEach((id, i) => { $(id).value = String(Math.max(0, Math.min(100, Math.round((Number(levels[i]) || 0) / 5) * 5))); });
    applyLights();
  };
  wireTools({ i18n, memory, state, verdict, costume, best, signal, knock, togglePull, setLights, renderStrip });
  wirePlays({ i18n, t, memory, sound, state, stage, verdict, costume, best, visit, signal, knock, togglePull, setLights, applyLights, renderStrip, renderScript, remember, model, board, pageName, $ });
  renderStrip();
  if (state.open) {
    stage.classList.add('is-open', 'is-instant');
    showStageControls();
    showRepertoire();
    state.revealed = 2;
    renderScript({ announce: false });
    signalAfterShow(450);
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
    // Escape in a text box clears or leaves the box; it doesn't end the show. From a fader or a check box it does.
    if (e.key === 'Escape' && state.open && !state.pulled && !typing(e.target)) togglePull();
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
    if ($('psst')) $('psst').textContent = extras.psstText();
    if (state.open) showRepertoire({ mark: false });
    renderStrip();
    dress();
    renderScript({ announce: false });
    if (visit >= 5) curtainCall();
  });
}
