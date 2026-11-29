// The 404 page: reads the address, fills in the honest strip (what went wrong, the way out), dresses the
// understudy, and runs the little show: three knocks, the curtain, the costume, the exit.
// Everything the visitor needs is in the strip before any of this runs; the show is extra.

import { diagnose, prepare } from './diagnose.js';
import { pickCostume, costumeLine } from './costume/index.js';
import { costumeArt, boardPath } from './costume/art.js';
import { clip, slugWords } from './text.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const $ = (id) => document.getElementById(id);
const prefersReducedMotion = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
const LINE_GAP_MS = 750;

function drawShapes(group, shapes) {
  group.replaceChildren();
  for (const s of shapes) {
    const node = document.createElementNS(SVG_NS, s.tag);
    for (const [k, v] of Object.entries(s.attrs)) if (v !== undefined && v !== null) node.setAttribute(k, String(v));
    if (s.text !== undefined) node.textContent = s.text;
    group.appendChild(node);
  }
}

export function startStage({ i18n, memory, sound, data }) {
  const ctx = prepare(data);
  const offline = globalThis.navigator?.onLine === false;
  const verdict = diagnose(location.pathname, ctx);
  const costume = pickCostume(verdict, { offline });
  const visit = memory.recordVisit(verdict.path || location.pathname, verdict.best);
  const best = verdict.best || '/';
  const stage = $('stage');
  const state = { knocks: 0, open: visit > 1, pulled: false, revealed: 0, events: [] };
  const t = i18n.t;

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
    $('asked').hidden = false;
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
    document.title = t('titles.404path', { path: clip(shown, 40) });
    const sign = $('exit-sign');
    sign.href = best;
    $('exit-sign-to').textContent = `→ ${pageName(best)}`;
    $('easel-tonight').textContent = t('stage.tonight').toUpperCase();
    $('easel-by').textContent = t('stage.performedBy');
    $('easel-path').textContent = verdict.blocked ? '/ . . .' : clip(shown, 15);
    $('knock-label').textContent = state.knocks === 0 ? t('stage.knock') : t('stage.knockAgain', { n: state.knocks + 1 });
    $('pull').textContent = state.pulled ? t('stage.putBack') : t('stage.pull');
    $('sound-label').textContent = sound.on ? t('strip.soundOn') : t('strip.soundOff');
  }

  // ---- The prompt book: the script as text. Screen readers hear new lines through the announcer.
  function model() {
    const who = t('script.who');
    const lines = [['act', t('script.act')], ['dir', t('script.dark')]];
    if (offline) lines.push(['dir', t('script.offline')]);
    if (visit === 1) {
      for (let k = 1; k <= state.knocks; k += 1) lines.push(['dir', t(`script.knock${k}`)]);
    } else {
      lines.push(['dir', t(`script.visit${Math.min(visit, 5)}`, { n: visit })]);
    }
    if (!state.open) return lines;
    if (costume.blocked) {
      lines.push(['dir', t('script.blocked')]);
    } else {
      lines.push(['dir', t('script.enter', { costume: t(`costumes.${costume.type}`) })]);
      lines.push(['say', who, costumeLine(costume, i18n.lines)]);
    }
    lines.push(['whisper', who, t('script.whisper'), whyText()]);
    lines.push(['dir', t('script.points')]);
    lines.push(['exit', t('script.exit', { page: pageName(best) }), best]);
    for (const e of state.events) {
      if (e === 'pulled') lines.push(['dir', t('script.pulled')], ['say', who, t('script.pulledLine')]);
      if (e === 'restored') lines.push(['dir', t('script.restored')]);
      if (e === 'lights') lines.push(['dir', t('script.lightsOut')], ['say', who, t('script.lightsLine')]);
    }
    return lines;
  }

  function lineNode([kind, a, b, c]) {
    const li = document.createElement('li');
    li.className = `line line--${kind}`;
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
    if (kind === 'say') return `${a}: ${b}`;
    return a;
  }

  function renderScript({ announce = true } = {}) {
    const lines = model();
    const list = $('script');
    const shown = Math.min(state.revealed, lines.length);
    const before = list.children.length;
    list.replaceChildren(...lines.slice(0, shown).map(lineNode));
    if (announce && shown > before) {
      const fresh = lines.slice(before, shown);
      for (let i = before; i < shown; i += 1) list.children[i].classList.add('line--new');
      $('announcer').textContent = fresh.map(lineText).join(' ');
    }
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
  function dress() {
    $('flat-board').setAttribute('d', boardPath(costume.seed, visit >= 3));
    drawShapes($('costume-art'), costumeArt(costume));
    stage.classList.toggle('is-torn', visit >= 3);
    stage.classList.toggle('is-secret', Boolean(costume.secret));
  }

  function openCurtain() {
    state.open = true;
    stage.classList.add('is-open');
    sound.play('curtain');
    $('knock').hidden = true;
    $('knock-hint').hidden = true;
    $('pull').hidden = costume.blocked;
    revealAll();
  }

  function knock() {
    if (state.knocks >= 3) return;
    state.knocks += 1;
    sound.play('knock');
    stage.classList.remove('is-knocked');
    void stage.getBoundingClientRect();
    stage.classList.add('is-knocked');
    document.querySelectorAll('.knocks i').forEach((dot, i) => dot.classList.toggle('on', i < state.knocks));
    state.revealed = model().length;
    renderScript();
    renderStrip();
    if (state.knocks === 3) setTimeout(openCurtain, prefersReducedMotion() ? 0 : 450);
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

  // ---- Small life on stage: the ghost's eyes follow the pointer and blink; the ghost light can be switched off.
  function liven() {
    const svg = stage.querySelector('svg');
    const eyes = [...stage.querySelectorAll('.ghost__eye')];
    if (prefersReducedMotion() || !svg || !eyes.length) return;
    let frame = 0;
    window.addEventListener('pointermove', (e) => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const r = svg.getBoundingClientRect();
        const dx = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width * 0.55)) / (r.width / 2)));
        const dy = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height * 0.3)) / (r.height / 2)));
        for (const eye of eyes) eye.setAttribute('transform', `translate(${(dx * 4).toFixed(1)} ${(dy * 3).toFixed(1)})`);
      });
    }, { passive: true });
    const blink = () => {
      for (const eye of eyes) eye.setAttribute('ry', '1.5');
      setTimeout(() => { for (const eye of eyes) eye.setAttribute('ry', '10'); }, 140);
      setTimeout(blink, 2600 + Math.random() * 4200);
    };
    setTimeout(blink, 2000);
  }

  function lightsOut() {
    if (stage.classList.contains('is-dark')) return;
    stage.classList.add('is-dark');
    sound.play('fall');
    state.events.push('lights');
    state.revealed = model().length;
    renderScript();
    setTimeout(() => stage.classList.remove('is-dark'), 1800);
  }

  // ---- Wire up.
  dress();
  liven();
  renderStrip();
  $('tools').hidden = false;
  $('actions').hidden = false;
  if (state.open) {
    stage.classList.add('is-open', 'is-instant');
    $('knock').hidden = true;
    $('knock-hint').hidden = true;
    $('pull').hidden = costume.blocked;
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
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '');
    if (!typing && !e.metaKey && !e.ctrlKey && !e.altKey && (e.key || '').toLowerCase() === 'l') lightsOut();
  });
  $('ghostlight').addEventListener('click', lightsOut);
  $('sound').addEventListener('click', async () => {
    const on = await sound.setOn(!sound.on);
    $('sound').setAttribute('aria-pressed', String(on));
    renderStrip();
    if (on && visit >= 5) sound.play('applause');
  });
  i18n.onChange(() => {
    renderStrip();
    dress();
    renderScript({ announce: false });
    if (visit >= 5) curtainCall();
  });
}
