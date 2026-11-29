// Small string helpers shared by the diagnosis, the costume and the script. No DOM here, so Node tests can import it.

/** Characters that ride along when a link is copied out of a chat message or a sentence. */
export const TRAILING_JUNK = ')]}.,;:!?"\'>*`';

/** Split an address segment into words: dashes, underscores, dots, plus signs and camelCase all count as gaps. */
export function slugWords(segment) {
  return String(segment)
    .replace(/\.[a-z0-9]{1,5}$/i, '')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .split(/[-_\s.+~=,;:]+/)
    .map((w) => w.trim())
    .filter(Boolean);
}

/** "the-page-you-wanted" → "The Page You Wanted", each word cut to `maxWord` characters, at most `maxWords` words. */
export function titleFromSlug(segment, { maxWords = 6, maxWord = 24 } = {}) {
  const words = slugWords(segment).slice(0, maxWords).map((w) => w.slice(0, maxWord));
  return words.map((w) => (/^[a-z]/.test(w) ? w[0].toUpperCase() + w.slice(1) : w)).join(' ');
}

/** Shorten long text for display, keeping the end that matters least. */
export function clip(text, max) {
  const s = String(text);
  return s.length <= max ? s : `${s.slice(0, Math.max(1, max - 1))}…`;
}

/** Fill {named} slots. Missing slots stay visible as {name} so a bad translation is easy to spot in tests. */
export function fill(template, slots = {}) {
  return String(template).replace(/\{(\w+)\}/g, (m, key) => (slots[key] === undefined ? m : String(slots[key])));
}

/** Leetspeak-folded lowercase word, used only for the blocked-word check. */
export function fold(word) {
  const map = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's' };
  return String(word)
    .toLowerCase()
    .replace(/[013457@$]/g, (c) => map[c]);
}
