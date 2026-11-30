// Reads a missing address and says, in plain words, what most likely went wrong with it.
// Pure function: data comes in (content/*.json), a verdict comes out. The rules run in a fixed order; the first that fits wins.

import { TRAILING_JUNK, slugWords, fold } from './text.js';
import { nearest, within, describeEdit, alsoClose, closeness, editDistance } from './match.js';

const SELF_404 = new Set(['404', '404.html', '404.htm', '404.php', '404.aspx', 'error-404', 'error404', '404-page', 'page-404', 'not-found.html']);
const LITERAL = new Set([
  'this-does-not-exist', 'this-page-does-not-exist', 'this-page-doesnt-exist', 'does-not-exist', 'doesnt-exist', 'does-not-exists',
  'nonexistent', 'non-existent', 'not-found', 'notfound', 'page-not-found', 'missing', 'missing-page', 'nothing', 'nothing-here',
  'nowhere', 'lost', 'i-am-lost', 'im-lost', 'get-lost', 'broken', 'broken-link', 'dead-link', 'void', 'fake', 'fake-page', 'gone',
  'this-route-does-not-exist', 'route-does-not-exist', 'this-url-does-not-exist', 'not-a-real-page', 'not-real', 'i-do-not-exist',
]);
const JS_VALUES = new Set(['undefined', 'null', 'nan', '[object object]', 'object-object', 'nil', 'none']);
const TEST_WORDS = new Set([
  'test', 'testing', 'test123', 'tests', 'foo', 'bar', 'baz', 'foobar', 'hello', 'hello-world', 'helloworld', 'hi', 'hey', 'abc', 'xyz',
  'sample', 'example', 'demo', 'temp', 'tmp', 'blah', 'whatever', 'random', 'anything', 'something', 'idk', 'lol',
]);
const EXTENSIONS = {
  php: 'PHP', php5: 'PHP', phtml: 'PHP', asp: 'ASP', aspx: 'ASP.NET', jsp: 'Java server pages', do: 'Java Struts', action: 'Java Struts',
  cgi: 'CGI scripts', pl: 'Perl', py: 'Python files', rb: 'Ruby files', htm: 'old-style .htm pages', html: '.html pages',
  shtml: 'server-side includes', cfm: 'ColdFusion', json: 'JSON files', xml: 'XML files', txt: 'text files', md: 'Markdown files',
};
// Status codes people type to test a 404 page. The name stays in English: it is the code's name, not prose.
export const STATUS_CODES = {
  200: 'OK', 201: 'Created', 204: 'No Content', 301: 'Moved Permanently', 302: 'Found', 304: 'Not Modified',
  400: 'Bad Request', 401: 'Unauthorized', 403: 'Forbidden', 405: 'Method Not Allowed', 408: 'Request Timeout', 410: 'Gone',
  418: "I'm a teapot", 429: 'Too Many Requests', 451: 'Unavailable For Legal Reasons', 500: 'Internal Server Error',
  502: 'Bad Gateway', 503: 'Service Unavailable', 504: 'Gateway Timeout',
};
// Characters nobody sees that ride along when a link is copied out of a chat or a document: controls, the soft hyphen,
// zero-width spaces, direction marks and overrides (which can also make an address read backwards), the byte-order
// mark. Not the zero-width joiners: Hindi spelling and emoji families need them.
// eslint-disable-next-line no-control-regex -- control characters are what this takes out
const INVISIBLE = /[\u0000-\u001f\u007f\u00ad\u200b\u200e\u200f\u202a-\u202e\u2060-\u2064\u2066-\u2069\ufeff]/g;
// A page found again in plain letters ("tíckets", full-width "ｔｉｃｋｅｔｓ") counts only when the plain address is that
// page, or one sure step from it.
const SURE = new Set(['case', 'plural', 'synonym', 'trailingJunk', 'extension', 'typo']);
const KEYBOARD_ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm', '1234567890', 'qazwsxedc', 'poiuytrewq', 'lkjhgfdsa', 'mnbvcxz'];
const MAX_SANE_LENGTH = 80;

/** Build the lookup tables once per data set. */
export function prepare(data) {
  const routes = data.routes.map((r, i) => ({ ...r, slug: r.path.replace(/^\//, ''), rank: i }));
  const routeBySlug = new Map(routes.map((r) => [r.slug, r]));
  const synonymOf = new Map();
  const candidates = [];
  for (const r of routes) if (r.slug) candidates.push({ word: r.slug, path: r.path, rank: r.rank, slug: true });
  for (const [path, words] of Object.entries(data.synonyms)) {
    if (!path.startsWith('/')) continue;
    const rank = routes.find((r) => r.path === path)?.rank ?? 99;
    for (const w of words) {
      if (!synonymOf.has(w)) synonymOf.set(w, path);
      if (w.length >= 4) candidates.push({ word: w, path, rank: rank + 0.5 });
    }
  }
  // The same pages in the site's other languages ("cari" is Malay for search, "टिकट" Hindi for tickets). English wins
  // a word both languages share. Keys are lowercase and NFC, like the address they are compared with.
  const spoken = new Map();
  for (const [lang, table] of Object.entries(data.synonyms._languages || {})) {
    if (lang.startsWith('_')) continue;
    for (const [path, words] of Object.entries(table)) {
      for (const w of words) {
        const key = w.normalize('NFC').toLowerCase();
        if (!spoken.has(key) && !synonymOf.has(key) && !routeBySlug.has(key)) spoken.set(key, { path, lang });
      }
    }
  }
  return {
    routes,
    routeBySlug,
    synonymOf,
    spoken,
    candidates,
    bots: data.bots,
    absent: new Set(data.absent),
    blocked: new Set(data.blocked),
    longestRoute: Math.max(...routes.map((r) => r.path.length)),
  };
}

/** A run along a keyboard row, or one key held down: a hand on the keyboard rather than a word. */
function isKeyboardRun(word) {
  const w = word.toLowerCase();
  if (!/^[a-z0-9]{4,}$/.test(w)) return false;
  return KEYBOARD_ROWS.some((row) => row.includes(w.slice(0, 4))) || /(.)\1{3,}/.test(w);
}

/** Almost no vowels in a long word: probably not a word at all. Checked after typos, so "srch" can still be a typo. */
function isConsonantSoup(word) {
  const w = word.toLowerCase();
  if (!/^[a-z]{6,}$/.test(w)) return false;
  const vowels = (w.match(/[aeiouy]/g) || []).length;
  return vowels / w.length < 0.12;
}

function botProbe(lowerPath, segments, bots) {
  for (const probe of bots) {
    const m = probe.match.toLowerCase();
    if (m.includes('/') ? lowerPath.includes(m) : segments.some((s) => s === m || s.startsWith(`${m}.`) || s.startsWith(`${m}-`) || (m.startsWith('.') && s.endsWith(m)))) {
      return probe;
    }
  }
  return null;
}

/**
 * A word of a longer address that is one letter off a page's name ("cheap-tikets", "our-pricng"). Four-letter words
 * count only when two letters swapped ("old-blgo"): "lost" is one letter from cast, cost and post.
 */
function nearWord(words, candidates) {
  for (const w of words) {
    if (w.length < 4 || !/^[a-z]+$/.test(w)) continue;
    const near = within(w, candidates)[0];
    if (!near || near.dist !== 1 || (w.length === 4 && describeEdit(w, near.word).kind !== 'transpose')) continue;
    return { word: w, target: near.word, path: near.path };
  }
  return null;
}

/**
 * Other pages a longer address names besides the best one, for "Also close": a word that is a page's name or another
 * name for it ("/team-blog": the notes, for "blog"), or one letter off one (the same rule as nearWord). Never the
 * best page or the home page, at most two: [{ path, word, reason }].
 */
function otherPages(words, ctx, best) {
  const out = [];
  const add = (path, word, reason) => {
    if (path && path !== best && path !== '/' && out.length < 2 && !out.some((o) => o.path === path)) out.push({ path, word, reason });
  };
  for (const w of words) add(ctx.routeBySlug.get(w)?.path ?? ctx.synonymOf.get(w), w, ctx.routeBySlug.has(w) ? 'named' : 'alias');
  for (const w of words) {
    if (w.length < 4 || !/^[a-z]+$/.test(w) || ctx.synonymOf.has(w)) continue;
    for (const c of within(w, ctx.candidates)) {
      if (c.dist === 1 && (w.length > 4 || describeEdit(w, c.word).kind === 'transpose')) add(c.path, c.word, closeness(w, c.word, 1));
    }
  }
  return out;
}

/** "/cari", "/टिकट", "/tiket-murah": a page named in Malay or Hindi. Other pages the same part names are offered too. */
function inAnotherLanguage(segment, ctx) {
  // "/cari)" copied out of a chat is still "cari".
  let typed = segment.normalize('NFC');
  while (typed.length > 1 && TRAILING_JUNK.includes(typed[typed.length - 1])) typed = typed.slice(0, -1);
  const seg = typed.toLowerCase();
  const typedWords = slugWords(typed);
  const words = typedWords.map((w) => w.toLowerCase());
  const at = words.findIndex((w) => ctx.spoken.has(w));
  const hit = ctx.spoken.get(seg) || (at >= 0 ? ctx.spoken.get(words[at]) : null);
  if (!hit) return null;
  // Name only what really is in the other language: "/buy-tiket" is half English, so the Malay word is "tiket".
  const word = ctx.spoken.has(seg) || words.every((w) => ctx.spoken.has(w)) ? typed : typedWords[at];
  const also = [];
  for (const w of words) {
    const other = ctx.spoken.get(w) || (ctx.synonymOf.has(w) ? { path: ctx.synonymOf.get(w) } : null);
    if (other && other.path !== hit.path && other.path !== '/' && also.length < 2 && !also.some((o) => o.path === other.path)) also.push({ path: other.path, word: w, reason: 'alias' });
  }
  return { ...hit, also, word };
}

function nearAbsent(seg, absent) {
  if (seg.length < 4) return null;
  for (const w of absent) if (w.length >= 4 && Math.abs(w.length - seg.length) <= 1 && editDistance(seg, w) === 1) return w;
  return null;
}

function containsBlocked(segments, blocked) {
  return segments.some((seg) => slugWords(seg).some((w) => blocked.has(fold(w))));
}

/**
 * @param {string} rawPath location.pathname as the browser sent it (still percent-encoded)
 * @param {ReturnType<typeof prepare>} ctx
 * @returns {{kind: string, info: object, best: string|null, also: {path: string, word: string, reason: string}[], exits: string[], path: string, segments: string[], blocked: boolean}}
 */
export function diagnose(rawPath, ctx) {
  const raw = String(rawPath || '/');
  let path;
  try {
    path = decodeURIComponent(raw);
  } catch {
    return verdict('encoding', {}, null, raw, [], false, ctx);
  }
  // Invisible characters are taken out before anything else reads or shows the address; if what is left is a real
  // page, they were the whole problem.
  const seen = path.replace(INVISIBLE, '');
  if (seen !== path) {
    path = seen || '/';
    const real = ctx.routeBySlug.get(path.replace(/^\/|\/$/g, ''));
    if (real) return verdict('invisible', {}, real.path, path, path.split('/').filter(Boolean), false, ctx);
  }
  const lowerFull = path.toLowerCase();
  const rawSegments = path.split('/').filter(Boolean);
  const segments = rawSegments.map((s) => s.toLowerCase());
  const blocked = containsBlocked(segments, ctx.blocked);
  const first = segments[0] || '';
  const done = (kind, info = {}, best = null, also = []) => verdict(kind, info, best, path, rawSegments, blocked, ctx, also);

  if (segments.length === 1 && SELF_404.has(first)) return done('self404');
  if (segments.length === 1 && LITERAL.has(first)) return done('literal', { seg: rawSegments[0] });
  if (segments.length === 1 && JS_VALUES.has(first)) return done('jsValue', { seg: rawSegments[0] });
  if (segments.length === 1 && TEST_WORDS.has(first)) return done('testWord', { seg: rawSegments[0] });
  // Deep addresses that say what they are: "/deep/lost/page" is lost, "/x/y" and "/a/b/c" are somebody testing.
  if (segments.length > 1) {
    const literalAt = segments.findIndex((sg) => LITERAL.has(sg));
    if (literalAt >= 0 && !ctx.routeBySlug.has(first)) return done('literalDeep', { seg: rawSegments[literalAt], depth: segments.length });
    // One or two plain characters each; an emoji is one character but two JavaScript units ("/🎭/x" is not a test).
    if (segments.every((sg) => /^[\x21-\x7e]{1,2}$/.test(sg) || TEST_WORDS.has(sg))) return done('testWord', { seg: rawSegments.join('/') });
  }

  const probe = botProbe(lowerFull, segments, ctx.bots);
  if (probe) return done('bot', { seg: rawSegments.join('/'), thing: probe.thing });

  // An address in one of the site's other languages: the whole first part, or else its first word that is one.
  const said = inAnotherLanguage(rawSegments[0] || '', ctx);
  if (said) return done(`${said.lang}Word`, { seg: said.word }, said.path, said.also);

  // Accents and full-width letters (an input method left on): read again in plain letters.
  const plain = path.normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
  if (plain !== path && !/[^\x20-\x7e]/.test(plain)) {
    const real = ctx.routeBySlug.get(plain.replace(/^\/|\/$/g, '').toLowerCase());
    const again = real ? null : diagnose(encodeURI(plain), ctx);
    const target = real ? real.path : (SURE.has(again.kind) && again.info.edit !== 'near' ? again.best : null);
    if (target) return done('folded', { seg: rawSegments.join('/'), plain: plain.replace(/^\//, '') }, target);
  }

  if (/[^\x20-\x7e]/.test(path)) {
    const emoji = /\p{Extended_Pictographic}/u.test(path);
    return done(emoji ? 'emoji' : 'nonAscii', { seg: rawSegments.join('/') });
  }
  if (path.length > MAX_SANE_LENGTH) return done('tooLong', { n: path.length, longest: ctx.longestRoute });

  // Strip what rides along from chat messages; if a real page is left underneath, that was the whole problem.
  let work = lowerFull;
  const junk = [];
  while (work.length > 1 && TRAILING_JUNK.includes(work[work.length - 1])) {
    junk.unshift(work[work.length - 1]);
    work = work.slice(0, -1);
  }
  if (junk.length && ctx.routeBySlug.has(work.replace(/^\//, '').replace(/\/$/, ''))) {
    return done('trailingJunk', { ch: junk.join('') }, work.replace(/\/$/, '') || '/');
  }

  if (/\/\/+/.test(work)) {
    const collapsed = work.replace(/\/\/+/g, '/');
    const slug = collapsed.replace(/^\//, '').replace(/\/$/, '');
    if (ctx.routeBySlug.has(slug)) return done('doubleSlash', {}, ctx.routeBySlug.get(slug).path);
    work = collapsed;
  }
  work = work.replace(/\/$/, '');

  const extMatch = work.match(/^(.*?)\.([a-z0-9]{2,6})$/);
  if (extMatch && EXTENSIONS[extMatch[2]] && !extMatch[1].includes('.')) {
    const base = extMatch[1].replace(/^\//, '');
    const target = ctx.routeBySlug.get(base)?.path ?? ctx.synonymOf.get(base);
    if (target) return done('extension', { ext: extMatch[2] }, target);
    if (extMatch[2] !== 'html' && extMatch[2] !== 'htm') return done('extensionUnknown', { ext: extMatch[2], tech: EXTENSIONS[extMatch[2]] }, null);
    work = extMatch[1];
  }

  const parts = work.split('/').filter(Boolean);
  const head = parts[0] || '';
  const typedHead = rawSegments[0] || '';

  if (parts.length === 1 && typedHead !== head && ctx.routeBySlug.has(head)) {
    return done('case', { seg: typedHead, lower: head }, ctx.routeBySlug.get(head).path);
  }

  if (parts.length > 1) {
    // The rest of a deep address may name another page too ("/team/blog"): offered under the best one.
    const rest = parts.slice(1).flatMap((p) => slugWords(p)).map((w) => w.toLowerCase());
    const real = ctx.routeBySlug.get(head);
    if (real) return done('deepPath', { prefix: real.path, rest: `/${rawSegments.slice(1).join('/')}` }, real.path, otherPages(rest, ctx, real.path));
    const alias = ctx.synonymOf.get(head);
    if (alias) return done('deepSynonym', { head: `/${typedHead}` }, alias, otherPages(rest, ctx, alias));
  }

  const seg = head;
  const plural = seg.endsWith('s') && !seg.endsWith('ss') ? seg.slice(0, -1) : `${seg}s`;
  if (ctx.routeBySlug.has(plural)) return done('plural', { seg: typedHead }, ctx.routeBySlug.get(plural).path);

  if (ctx.absent.has(seg)) return done('absent', { seg: typedHead }, '/');
  if (ctx.synonymOf.has(seg)) return done('synonym', { seg: typedHead }, ctx.synonymOf.get(seg));

  if (parts.length === 1 && SELF_404.has(seg)) return done('self404'); // "/404." copied from a sentence, "/404)"
  if (/^\d+$/.test(seg)) {
    return STATUS_CODES[seg] ? done('statusCode', { code: seg, name: STATUS_CODES[seg] }) : done('numbers', { seg: typedHead });
  }
  if (isKeyboardRun(seg)) return done('mash', { seg: typedHead });

  // One slip from a feature this site does not have ("/acount", "/profle", "/acounts") is still that feature, not the
  // nearest real page that happens to be one slip away too.
  const missing = nearAbsent(seg, ctx.absent) || (seg.endsWith('s') ? nearAbsent(seg.slice(0, -1), ctx.absent) : null);
  if (missing) return done('absent', { seg: missing }, '/');

  const near = nearest(seg, ctx.candidates);
  if (near) {
    const edit = describeEdit(seg, near.word);
    // A space is invisible in a sentence: it is shown as ␣ ("/tickets%20" from a pasted link).
    const shown = (c) => (c === ' ' ? '␣' : c ?? '');
    const info = { seg: typedHead, target: near.word, edit: edit.kind, char: shown(edit.char), want: shown(edit.want), chars: edit.chars ?? '' };
    return done('typo', info, near.path, alsoClose(seg, ctx.candidates, near.path));
  }

  const words = slugWords(seg).map((w) => w.toLowerCase());
  const absentWord = words.find((w) => ctx.absent.has(w));
  if (absentWord) return done('absent', { seg: absentWord }, '/');
  const synWord = words.find((w) => ctx.synonymOf.has(w));
  if (synWord) {
    // "/team-blog": the first word decides, the others are offered too.
    const best = ctx.synonymOf.get(synWord);
    return done('synonymWord', { seg: typedHead, word: synWord }, best, otherPages(words, ctx, best));
  }

  const typoWord = words.length > 1 ? nearWord(words, ctx.candidates) : null;
  if (typoWord) return done('typoWord', { seg: typedHead, word: typoWord.word, target: typoWord.target }, typoWord.path, otherPages(words, ctx, typoWord.path));

  if (isConsonantSoup(seg)) return done('mash', { seg: typedHead });
  if (parts.length > 1) return done('deepUnknown', { seg: typedHead, depth: parts.length });
  return done('unknown', { seg: typedHead || path });
}

function verdict(kind, info, best, path, segments, blocked, ctx, also = []) {
  const exits = [];
  for (const p of [best, '/', '/search']) if (p && !exits.includes(p)) exits.push(p);
  return { kind, info, best, also, exits, path, segments, blocked, longestRoute: ctx.longestRoute };
}
