// Which costume the understudy wears for an address, and what it says in it.
// Deterministic: the same address always gets the same costume and the same line.

import { slugWords, titleFromSlug, clip, fill } from '../text.js';
import { seeded } from '../hash.js';

/** Secret roles: famous theatre words that aren't on the programme. */
export const SECRET_ROLES = {
  hamlet: 'skull', 'to-be-or-not-to-be': 'skull', yorick: 'skull', 'alas-poor-yorick': 'skull',
  'exit-pursued-by-a-bear': 'bear', 'pursued-by-a-bear': 'bear', bear: 'bear',
  macbeth: 'scottish', 'the-scottish-play': 'scottish', 'scottish-play': 'scottish',
  'break-a-leg': 'leg',
  ghost: 'ghost', 'ghost-light': 'ghost', ghostlight: 'ghost', boo: 'ghost',
  understudy: 'mirror', 'the-understudy': 'mirror',
  romeo: 'balcony', juliet: 'balcony', 'romeo-and-juliet': 'balcony', wherefore: 'balcony',
  phantom: 'chandelier', 'phantom-of-the-opera': 'chandelier', 'the-phantom': 'chandelier', chandelier: 'chandelier',
  encore: 'roses', bravo: 'roses', 'standing-ovation': 'roses', applause: 'roses',
  intermission: 'interval', interval: 'interval', 'the-interval': 'interval',
  'green-room': 'greenroom', greenroom: 'greenroom', backstage: 'greenroom', 'dressing-room': 'greenroom',
  // What developers type first on a 404 page: status codes and the values code writes when something is missing.
  418: 'teapot', teapot: 'teapot', 'im-a-teapot': 'teapot', coffee: 'teapot',
  500: 'faint', 'internal-server-error': 'faint', 'server-error': 'faint', crash: 'faint',
  410: 'gone',
  200: 'fine', '200-ok': 'fine',
  null: 'void', undefined: 'void', nan: 'void', nil: 'void',
  // Every common status code has a role of its own, a scene from a real theatre (drawn in draw-status.js).
  301: 'transfer', 302: 'touring', 304: 'longrun', 400: 'garbled', 401: 'stagedoor', 403: 'castonly', 405: 'houserules',
  408: 'cue', 429: 'bows', 451: 'censor', 502: 'prompt', 503: 'dark', 504: 'bus',
  // The brief's own world: The Last Transmission.
  radio: 'radio', transmission: 'radio', 'the-last-transmission': 'radio', 'last-transmission': 'radio', signal: 'radio',
  frequency: 'radio', broadcast: 'radio', 'on-air': 'radio',
  // Whoever is marking tonight's show: the understudy takes a turn in the judge's chair.
  judge: 'judge', judges: 'judge',
};
const CODE_VALUES = { null: 'null', undefined: 'undefined', nan: 'NaN', nil: 'nil' };

/** Every role, for the repertoire count: ordinary costumes first, then the secret ones. */
export const ORDINARY_ROLES = ['pricing', 'article', 'login', 'shop', 'about', 'contact', 'docs', 'careers', 'events', 'generic', 'numbers', 'vault', 'keyboard', 'testcard', 'self404', 'literal', 'breadcrumb'];
// The status-code company: every role a number plays, in number order (listed after the others on the programme).
export const STATUS_ROLE_TYPES = [...new Set(Object.keys(SECRET_ROLES).filter((k) => /^\d+$/.test(k)).map((k) => SECRET_ROLES[k]))];
// The emoji role has no word: any address with an emoji in it gets it (see pickCostume).
export const SECRET_ROLE_TYPES = [...new Set([...Object.values(SECRET_ROLES).filter((r) => !STATUS_ROLE_TYPES.includes(r)), 'emoji', ...STATUS_ROLE_TYPES])];

/** Words that pick a costume, checked in this order (the first type with a matching word wins). */
export const COSTUME_WORDS = [
  ['login', ['login', 'signin', 'sign', 'signup', 'register', 'account', 'admin', 'dashboard', 'profile', 'password', 'user', 'users', 'auth', 'settings', 'logout', 'member', 'members']],
  ['pricing', ['pricing', 'price', 'prices', 'plans', 'plan', 'pro', 'premium', 'enterprise', 'subscribe', 'subscription', 'billing', 'upgrade', 'tickets', 'ticket', 'tix']],
  ['shop', ['shop', 'store', 'product', 'products', 'cart', 'basket', 'checkout', 'buy', 'order', 'orders', 'merch', 'item', 'items', 'sale', 'deals', 'gift']],
  ['careers', ['careers', 'career', 'jobs', 'job', 'hiring', 'join', 'work', 'apply', 'vacancies', 'internship', 'intern']],
  ['events', ['events', 'event', 'calendar', 'schedule', 'shows', 'show', 'agenda', 'tonight', 'conference', 'meetup', 'webinar', 'whats', 'programme', 'program']],
  ['contact', ['contact', 'email', 'mail', 'phone', 'call', 'address', 'location', 'reach', 'hello']],
  ['docs', ['docs', 'doc', 'documentation', 'help', 'faq', 'faqs', 'guide', 'manual', 'api', 'wiki', 'tutorial', 'howto', 'readme', 'reference', 'support', 'notes']],
  ['about', ['about', 'team', 'people', 'company', 'who', 'mission', 'crew', 'cast', 'founders', 'story']],
  ['article', ['blog', 'news', 'post', 'posts', 'article', 'articles', 'journal', 'press', 'stories', 'updates']],
];

function titleOf(segments) {
  const meaningful = [...segments].reverse().find((s) => /\p{L}/u.test(s) && slugWords(s).length);
  return meaningful ? clip(titleFromSlug(meaningful), 48) : '';
}

/**
 * @param {{kind: string, segments: string[], path: string, blocked: boolean, info: object}} verdict from diagnose()
 * @param {{offline?: boolean}} options
 * @returns {{type: string, title: string, n?: string, thing?: string, secret?: boolean, blocked?: boolean, seed: string}}
 */
export function pickCostume(verdict, { offline = false } = {}) {
  const segs = verdict.segments.map((s) => s.toLowerCase());
  // A code or a number read through a stray full stop or an ending ("/451.", "/500.html") plays as the number itself.
  if (verdict.kind === 'statusCode' || verdict.kind === 'numbers') segs[0] = segs[0].match(/^\d+/)?.[0] ?? segs[0];
  const seed = verdict.path || '/';
  const title = titleOf(verdict.segments) || 'Somewhere';
  const make = (type, extra = {}) => ({ type, title, seed, ...extra });

  if (offline) return make('offline');
  if (verdict.blocked) return make('blank', { blocked: true, title: '' });
  if (verdict.kind === 'self404') return make('self404');
  if (verdict.kind === 'literal') return make('literal');
  const hit = segs.find((s) => Object.prototype.hasOwnProperty.call(SECRET_ROLES, s));
  if (hit) return make(SECRET_ROLES[hit], { secret: true, ...(CODE_VALUES[hit] || /^\d+$/.test(hit) ? { title: CODE_VALUES[hit] || hit } : {}) });
  if (verdict.kind === 'emoji') {
    const faces = Array.from(verdict.path || '').filter((ch) => /\p{Extended_Pictographic}/u.test(ch)).slice(0, 3).join('');
    return make('emoji', { secret: true, title: faces || '?' });
  }
  if (verdict.kind === 'bot') return make('vault', { thing: verdict.info.thing });
  if (verdict.kind === 'numbers' || verdict.kind === 'statusCode') return make('numbers', { n: clip(segs[0], 12) });
  // What judges type most: a hand across the keyboard, or "test". Both get a costume of their own.
  if (verdict.kind === 'mash') return make('keyboard', { title: clip(segs[0].replace(/[^a-z0-9]/g, ''), 24) });
  if (verdict.kind === 'testWord') return make('testcard', { title: clip(verdict.segments.join('/'), 24) });
  const crumbs = () => make('breadcrumb', { title: clip(titleFromSlug(verdict.segments[0]), 24), crumbs: verdict.segments.slice(0, 4).map((sg) => clip(sg, 12)), n: String(verdict.segments.length), lost: verdict.kind === 'literalDeep' ? verdict.segments.findIndex((sg) => sg === verdict.info.seg) : 0 });
  if (verdict.kind === 'literalDeep') return crumbs();

  const words = segs.flatMap((s) => slugWords(s).map((w) => w.toLowerCase()));
  // A near miss ("tickts", "Cast", "pricng") dresses as the page it nearly was, and so does a page named in Malay or
  // Hindi, typed with accents, or carrying an invisible character.
  if (['typo', 'typoWord', 'plural', 'case', 'trailingJunk', 'extension', 'doubleSlash', 'msWord', 'hiWord', 'folded', 'invisible'].includes(verdict.kind)) {
    if (verdict.info.target) words.push(String(verdict.info.target).toLowerCase());
    if (verdict.best) words.push(...slugWords(verdict.best.slice(1)).map((w) => w.toLowerCase()));
  }
  for (const [type, list] of COSTUME_WORDS) {
    if (words.some((w) => list.includes(w))) return make(type);
  }
  // A deep address no costume word fits: every door of it, in cardboard.
  if (verdict.kind === 'deepUnknown') return crumbs();
  const lastWords = slugWords(verdict.segments[verdict.segments.length - 1] || '');
  if (lastWords.length >= 3) return make('article');
  return make('generic');
}

/** The understudy's line in this costume, in the current language. A return visit gets a different line. */
export function costumeLine(costume, lines, visit = 1) {
  const options = lines(costume.type === 'blank' ? 'generic' : costume.type);
  const start = seeded(`${costume.seed}#line`).int(options.length);
  const line = options[(start + visit - 1) % options.length];
  // A clipped title ends in "…"; the sentence's own full stop after it would make "…." of it.
  return fill(line, { title: costume.title, n: costume.n ?? '', thing: costume.thing ?? '' }).replace(/…\./g, '…');
}
