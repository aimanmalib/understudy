// The real pages of the theatre: "Get lost", the try-an-address box, and search.

import { seeded } from './hash.js';

/** Turn whatever someone typed into an address on this site. */
export function addressFrom(input) {
  const cleaned = String(input).trim().replace(/^https?:\/\/[^/]+/i, '').replace(/^\/+/, '');
  return `/${cleaned.split('/').map((part) => encodeURIComponent(part)).join('/')}`;
}

/** Pages whose name, description or synonyms contain every word of the query. */
export function searchPages(query, routes, describe, synonyms) {
  const words = String(query).toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  if (!words.length) return routes.map((r) => r.path);
  return routes
    .filter((r) => {
      const hay = [describe(r.path), r.path, ...(synonyms[r.path] || [])].join(' ').toLowerCase();
      return words.every((w) => hay.includes(w));
    })
    .map((r) => r.path);
}

export function startPage({ i18n, site, data }) {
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
      const title = document.getElementById('results-title');
      title.removeAttribute('data-i18n');
      if (!q) title.textContent = i18n.t('searchPage.all');
      else if (found.length) title.textContent = i18n.t('searchPage.results', { q });
      else title.textContent = i18n.t('searchPage.none', { q });
      const show = new Set(found.length ? found : data.routes.map((r) => r.path));
      for (const li of results.children) li.hidden = !show.has(li.dataset.path);
    };
    render();
    i18n.onChange(render);
  }
}
