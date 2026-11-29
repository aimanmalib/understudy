// Languages: English ships inside the bundle; Malay and Hindi load on demand from hashed JSON files.
// Every element with data-i18n="a.b.c" gets its text from the current language; data-i18n-label sets aria-label.

import { fill } from './text.js';

function lookup(obj, key) {
  return key.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
}

export function detectLanguage(languages, stored, preferred = []) {
  if (stored && languages.includes(stored)) return stored;
  for (const tag of preferred) {
    const base = String(tag).toLowerCase().split('-')[0];
    if (base === 'en') return 'en';
    if (languages.includes(base)) return base;
  }
  return 'en';
}

export function createI18n({ en, files, languages }) {
  const packs = { en };
  let lang = 'en';
  const listeners = new Set();

  function value(key) {
    const v = lookup(packs[lang].ui, key);
    return v === undefined ? lookup(en.ui, key) : v;
  }

  function t(key, slots) {
    const v = value(key);
    return typeof v === 'string' ? fill(v, slots) : key;
  }

  function lines(type) {
    return packs[lang].lines?.[type] || en.lines[type] || en.lines.generic;
  }

  async function load(code) {
    if (packs[code]) return packs[code];
    const res = await fetch(files[code], { credentials: 'same-origin' });
    if (!res.ok) throw new Error(`language ${code}: ${res.status}`);
    packs[code] = await res.json();
    return packs[code];
  }

  function apply(root = document) {
    document.documentElement.lang = lang;
    for (const el of root.querySelectorAll('[data-i18n]')) {
      const v = value(el.dataset.i18n);
      if (typeof v === 'string') el.textContent = v;
    }
    for (const el of root.querySelectorAll('[data-i18n-label]')) {
      const v = value(el.dataset.i18nLabel);
      if (typeof v === 'string') el.setAttribute('aria-label', v);
    }
    for (const btn of document.querySelectorAll('.lang[data-lang]')) {
      btn.setAttribute('aria-pressed', String(btn.dataset.lang === lang));
    }
  }

  async function use(code) {
    const next = languages.includes(code) ? code : 'en';
    try {
      await load(next);
      lang = next;
    } catch {
      lang = 'en';
    }
    apply();
    for (const fn of listeners) fn(lang);
    return lang;
  }

  return {
    t,
    lines,
    use,
    apply,
    onChange: (fn) => listeners.add(fn),
    get lang() {
      return lang;
    },
  };
}
