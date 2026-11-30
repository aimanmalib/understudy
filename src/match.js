// Finding the real page closest to a missing address: edit distance with swaps (Damerau–Levenshtein, optimal string alignment).

/** Edit distance counting insertions, deletions, substitutions and swaps of two neighbouring letters. */
export function editDistance(a, b) {
  const s = String(a);
  const t = String(b);
  if (s === t) return 0;
  if (!s.length) return t.length;
  if (!t.length) return s.length;
  const rows = s.length + 1;
  const cols = t.length + 1;
  const d = Array.from({ length: rows }, () => new Array(cols).fill(0));
  for (let i = 0; i < rows; i += 1) d[i][0] = i;
  for (let j = 0; j < cols; j += 1) d[0][j] = j;
  for (let i = 1; i < rows; i += 1) {
    for (let j = 1; j < cols; j += 1) {
      const cost = s[i - 1] === t[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && s[i - 1] === t[j - 2] && s[i - 2] === t[j - 1]) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
  }
  return d[rows - 1][cols - 1];
}

/** How far a word may drift before it stops counting as a typo: short words get less slack. */
export function allowedDistance(word) {
  const n = String(word).length;
  if (n <= 4) return 1;
  if (n <= 8) return 2;
  return 3;
}

/**
 * The single change that turns `typed` into `target`, when there is exactly one.
 * Returns { kind: 'transpose'|'missing'|'extra'|'wrong'|'near', char?, chars? }.
 */
export function describeEdit(typed, target) {
  const a = String(typed);
  const b = String(target);
  if (a.length === b.length) {
    const diff = [];
    for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) diff.push(i);
    if (diff.length === 2 && diff[1] === diff[0] + 1 && a[diff[0]] === b[diff[1]] && a[diff[1]] === b[diff[0]]) {
      return { kind: 'transpose', chars: `${b[diff[0]]}${b[diff[1]]}` };
    }
    if (diff.length === 1) return { kind: 'wrong', char: a[diff[0]], want: b[diff[0]] };
  }
  if (a.length + 1 === b.length) {
    for (let i = 0; i < b.length; i += 1) {
      if (a === b.slice(0, i) + b.slice(i + 1)) return { kind: 'missing', char: b[i] };
    }
  }
  if (a.length === b.length + 1) {
    for (let i = 0; i < a.length; i += 1) {
      if (b === a.slice(0, i) + a.slice(i + 1)) return { kind: 'extra', char: a[i] };
    }
  }
  return { kind: 'near' };
}

/** Every candidate within the allowed distance, best first: [{ word, path, rank, dist, score }]. */
export function within(word, candidates) {
  const w = String(word).toLowerCase();
  const out = [];
  for (const c of candidates) {
    const dist = editDistance(w, c.word);
    const limit = Math.min(allowedDistance(c.word), allowedDistance(w));
    if (dist === 0 || dist > limit) continue;
    const prefixBonus = c.word.startsWith(w.slice(0, 2)) ? 0 : 0.5;
    out.push({ ...c, dist, score: dist + prefixBonus });
  }
  // Ties go to a page's own name over another page's other name ("cst": Cast, not "cost" for Tickets), then the
  // lower rank (route order), then the shorter word.
  return out.sort((a, b) => a.score - b.score || Number(Boolean(b.slug)) - Number(Boolean(a.slug)) || a.rank - b.rank || a.word.length - b.word.length);
}

/**
 * Closest candidate within the allowed distance, or null.
 * `candidates` = [{ word, path, rank, slug? }]; ties go as in within(): a page's own name, route order, the shorter word.
 */
export function nearest(word, candidates) {
  return within(word, candidates)[0] ?? null;
}

/** Why a word is close to another, in a few plain words: two letters swapped, one letter off, or two or three. */
export function closeness(typed, target, dist = editDistance(typed, target)) {
  if (dist === 1) return describeEdit(typed, target).kind === 'transpose' ? 'swap' : 'letter';
  return dist === 2 ? 'two' : 'three';
}

/**
 * Other real pages just as close as the best one (the same number of edits away), for "Also close: …" when a
 * typo could be more than one page: "shoe" is one letter from "show" and from "shop". At most `max`, never the
 * best page or the home page (always a way out anyway), and never a page further off than the best match.
 * Each comes with the word it is close to and why: [{ path, word, reason }].
 */
export function alsoClose(word, candidates, best, max = 2) {
  const found = within(word, candidates);
  if (!found.length) return [];
  const { dist } = found[0];
  const out = [];
  for (const c of found) {
    if (c.dist > dist || c.path === best || c.path === '/' || out.some((o) => o.path === c.path)) continue;
    out.push({ path: c.path, word: c.word, reason: closeness(String(word).toLowerCase(), c.word, c.dist) });
    if (out.length === max) break;
  }
  return out;
}
