// Entry point for every page. The pages work without this file; it adds the show, languages and offline support.

import routes from '../content/routes.json';
import synonyms from '../content/synonyms.json';
import bots from '../content/bots.json';
import absent from '../content/absent.json';
import blocked from '../content/blocked.json';
import site from '../content/site.json';
import en from '../content/i18n/en.json';
import enCostumes from '../content/costumes/en.json';
import { createI18n, detectLanguage } from './i18n.js';
import { createMemory } from './memory.js';
import { createSound } from './sound.js';
import { startStage } from './stage.js';
import { startPage } from './pages.js';

const data = { routes: routes.routes, synonyms, bots: bots.probes, absent: absent.words, blocked: blocked.words };
const i18n = createI18n({ en: { ui: en, lines: enCostumes.lines }, files: __I18N_FILES__, languages: site.languages });
const memory = createMemory(site.storageKey, site.maxRemembered);
const sound = createSound();

document.documentElement.classList.add('js');
// A page change the browser carries as a view transition (the curtain, curtain.css) can be cut short by the browser
// itself (a hidden tab, a second click); its promises then reject with no one listening, and the console calls that an
// error. Nothing here waits on them, so they are let go quietly, on both sides of the page change.
const letGo = (e) => { for (const p of [e.viewTransition?.ready, e.viewTransition?.finished, e.viewTransition?.updateCallbackDone]) p?.catch(() => {}); };
addEventListener('pageswap', letGo);
addEventListener('pagereveal', letGo);
// "Pause motion", chosen on an earlier visit, holds on every page.
if (memory.load().still) document.documentElement.classList.add('is-still');

function wireCommon() {
  for (const btn of document.querySelectorAll('.lang[data-lang]')) {
    if (btn.dataset.lang !== 'en' && !__I18N_FILES__[btn.dataset.lang]) {
      btn.hidden = true;
      continue;
    }
    btn.addEventListener('click', async () => {
      const lang = await i18n.use(btn.dataset.lang);
      memory.set('lang', lang);
    });
  }
  const forget = document.getElementById('forget');
  if (forget) {
    document.getElementById('forget-wrap').hidden = false;
    forget.addEventListener('click', () => {
      memory.forget();
      document.getElementById('forget-done').textContent = i18n.t('stage.forgotten');
      document.dispatchEvent(new CustomEvent('memory:forgotten'));
    });
  }
}

async function main() {
  const stored = memory.load().lang;
  const lang = detectLanguage(site.languages, stored, navigator.languages || [navigator.language]);
  if (lang !== 'en') await i18n.use(lang);
  wireCommon();
  if (document.body.classList.contains('is-404')) startStage({ i18n, memory, sound, data, site });
  else startPage({ i18n, site, data, memory });

  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  }
  // Judges open the browser tools to check the status code. Someone is waiting for them there.
  if (document.body.classList.contains('is-404')) console.info(`%c${en.footer.consoleGhost}`, 'font: 13px/1.35 ui-monospace, monospace; color: #f1e6d6');
  console.info(`%c${en.footer.consoleNote}`, 'font: 14px/1.5 Georgia, serif; color: #c9a45c');
}

main();
