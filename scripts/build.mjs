// Build the static site into dist/: bundle JS and CSS with content hashes, write the language files,
// render every page from pages/*.html with the English copy, and copy public/.
// Usage: node scripts/build.mjs        (no flags; output goes to dist/)

import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const read = (rel) => readFile(path.join(root, rel), 'utf8');
const readJson = async (rel) => JSON.parse(await read(rel));

const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const hash = (text) => createHash('sha256').update(text).digest('hex').slice(0, 10);

/** Look up "a.b.0.c" in a nested object; throws on a missing key so a typo in a template fails the build. */
function lookup(obj, key) {
  const value = key.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
  if (value === undefined) throw new Error(`missing copy key: ${key}`);
  return value;
}

async function main() {
  const site = await readJson('content/site.json');
  const { routes } = await readJson('content/routes.json');
  const en = await readJson('content/i18n/en.json');

  await rm(dist, { recursive: true, force: true });
  await mkdir(path.join(dist, 'assets', 'i18n'), { recursive: true });

  // 1. Other languages become one hashed JSON file each, fetched only when someone picks that language.
  const i18nFiles = {};
  for (const lang of site.languages.filter((l) => l !== 'en')) {
    const exists = await readFile(path.join(root, `content/i18n/${lang}.json`)).then(() => true, () => false);
    if (!exists) {
      console.warn(`language ${lang}: content/i18n/${lang}.json missing, skipped`);
      continue;
    }
    const ui = await readJson(`content/i18n/${lang}.json`);
    const lines = (await readJson(`content/costumes/${lang}.json`)).lines;
    const body = JSON.stringify({ ui, lines });
    const name = `/assets/i18n/${lang}.${hash(body)}.json`;
    await writeFile(path.join(dist, name), body);
    i18nFiles[lang] = name;
  }

  // 2. JS + CSS bundles with content hashes.
  const result = await build({
    absWorkingDir: root,
    entryPoints: { app: 'src/main.js', style: 'src/styles/main.css' },
    bundle: true,
    minify: true,
    format: 'esm',
    target: ['es2020', 'safari15', 'chrome90', 'firefox90'],
    outdir: path.join(dist, 'assets'),
    entryNames: '[name].[hash]',
    assetNames: 'fonts/[name].[hash]',
    loader: { '.woff2': 'file' },
    metafile: true,
    legalComments: 'none',
    define: { __I18N_FILES__: JSON.stringify(i18nFiles) },
    logLevel: 'warning',
  });
  const outputs = Object.keys(result.metafile.outputs).map((p) => `/${path.relative(dist, path.join(root, p)).split(path.sep).join('/')}`);
  const js = outputs.find((p) => p.endsWith('.js'));
  const css = outputs.find((p) => p.endsWith('.css'));
  const displayFont = outputs.find((p) => p.includes('/fonts/im-fell-english'));
  const preload = displayFont ? `<link rel="preload" href="${displayFont}" as="font" type="font/woff2" crossorigin>` : '';

  // 3. Static files.
  await cp(path.join(root, 'public'), dist, { recursive: true });

  // 4. Service worker: not hashed (its address must stay fixed), but it carries the list of files to keep offline.
  const precache = [...routes.map((r) => r.path), js, css, ...Object.values(i18nFiles), '/favicon.svg', '/site.webmanifest'];
  const swVersion = hash(precache.join('|') + (await read('src/sw.js')));
  await build({
    absWorkingDir: root,
    entryPoints: ['src/sw.js'],
    bundle: true,
    minify: true,
    format: 'iife',
    target: ['es2020', 'safari15', 'chrome90', 'firefox90'],
    outfile: path.join(dist, 'sw.js'),
    define: { __PRECACHE__: JSON.stringify(precache), __VERSION__: JSON.stringify(swVersion) },
    logLevel: 'warning',
  });

  // 5. Pages. The 404 opens with a note for whoever reads its source (content/backstage.txt), as an HTML comment
  // after the doctype, so the page stays in standards mode.
  const layout = await read('pages/layout.html');
  const backstageText = (await read('content/backstage.txt')).replaceAll('{{repo}}', site.repo);
  if (/--|<!|^\s*-?>/.test(backstageText)) throw new Error('content/backstage.txt: an HTML comment cannot hold "--", "<!" or start with ">"');
  const backstage = `<!--${backstageText}-->\n`;
  const partials = { top: await read('pages/partials/top.html'), footer: await read('pages/partials/footer.html'), hero: await read('pages/partials/hero.html') };
  const host = new URL(site.origin).host;

  const render = (template, pagePath) => {
    let out = template;
    out = out.replace(/\{\{(top|footer|hero)\}\}/g, (m, name) => partials[name]);
    out = out.replace(/\{\{current:([^}]+)\}\}/g, (m, p) => (p === pagePath ? ' aria-current="page"' : ''));
    out = out.replace(/\{\{list:([\w.]+)\}\}/g, (m, key) =>
      lookup(en, key).map((item, i) => `<li><span data-i18n="${key}.${i}">${escapeHtml(item)}</span></li>`).join(''));
    out = out.replace(/\{\{pairs:([\w.]+)\}\}/g, (m, key) =>
      lookup(en, key).map((pair, i) =>
        `<li><span class="pair__a" data-i18n="${key}.${i}.0">${escapeHtml(pair[0])}</span> <span class="pair__b" data-i18n="${key}.${i}.1">${escapeHtml(pair[1])}</span></li>`).join(''));
    out = out.replace(/\{\{suggestions\}\}/g, () =>
      site.suggestions.map((s) => `<li><a href="${escapeHtml(s)}"><code>${escapeHtml(s)}</code></a></li>`).join(''));
    out = out.replace(/\{\{allpages\}\}/g, () =>
      routes.map((r) =>
        `<li data-path="${r.path}"><a href="${r.path}"><span data-i18n="pages.${r.path}">${escapeHtml(en.pages[r.path])}</span></a><span class="results__desc" data-i18n="searchPage.descriptions.${r.path}">${escapeHtml(en.searchPage.descriptions[r.path])}</span></li>`).join(''));
    out = out.replace(/\{\{i:([\w./-]+)\}\}/g, (m, key) => `<span data-i18n="${key}">${escapeHtml(lookup(en, key))}</span>`);
    out = out.replace(/\{\{t:([\w./-]+)\}\}/g, (m, key) => escapeHtml(lookup(en, key)));
    out = out.replace(/\{\{origin\}\}/g, site.origin).replace(/\{\{origin-host\}\}/g, host).replace(/\{\{repo\}\}/g, site.repo);
    return out;
  };

  const pages = [
    ...routes.map((r) => ({ file: r.file, path: r.path, src: `pages/${r.file}` })),
    { file: '404.html', path: null, src: 'pages/404.html' },
  ];
  for (const p of pages) {
    const body = render(await read(p.src), p.path);
    const title = p.path === null ? en.titles['404'] : p.path === '/' ? en.titles['/'] : en.titles.page.replace('{page}', en.pages[p.path]);
    const html = render(layout, p.path)
      .replaceAll('{{title}}', escapeHtml(title))
      .replace(/\{\{description\}\}/g, escapeHtml(en.meta.description))
      .replaceAll('{{canonical}}', p.path === null ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${site.origin}${p.path}">`)
      .replace('{{preload}}', preload)
      .replace('{{css}}', css)
      .replace('{{js}}', js)
      .replace('{{bodyClass}}', p.path === null ? 'is-404' : 'is-page')
      .replace('{{backstage}}\n', p.path === null ? backstage : '')
      .replace('{{page}}', p.path === null ? '404' : p.path)
      .replace('{{body}}', body);
    if (/\{\{[^}]+\}\}/.test(html)) throw new Error(`unrendered token in ${p.file}: ${html.match(/\{\{[^}]+\}\}/)[0]}`);
    await writeFile(path.join(dist, p.file), html);
  }

  // 6. Summary.
  const files = await readdir(path.join(dist, 'assets'));
  console.log(`built ${pages.length} pages · ${files.length} asset files · js ${js} · css ${css} · sw ${swVersion}`);
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
