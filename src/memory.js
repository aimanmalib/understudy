// What the theatre remembers about you: lost visits tonight and where they led. One localStorage key, nothing leaves
// the browser. Every access is wrapped: private windows and blocked storage simply mean "first visit, every time".

const NIGHT_MS = 6 * 60 * 60 * 1000; // a gap longer than this starts a new night

function blank() {
  return { v: 1, visits: 0, last: 0, lost: [], seen: [], sound: false, lang: null, still: false, commentary: false, door: null, huntBest: null, keysOff: false };
}

export function createMemory(key, max = 10, storage = globalThis.localStorage) {
  function load() {
    try {
      const raw = storage?.getItem(key);
      if (!raw) return blank();
      const data = JSON.parse(raw);
      if (!data || typeof data !== 'object') return blank();
      return {
        ...blank(),
        visits: Number.isFinite(data.visits) ? data.visits : 0,
        last: Number.isFinite(data.last) ? data.last : 0,
        lost: Array.isArray(data.lost) ? data.lost.filter((x) => x && typeof x.path === 'string').slice(0, max) : [],
        seen: Array.isArray(data.seen) ? data.seen.filter((x) => typeof x === 'string').slice(0, 64) : [],
        sound: data.sound === true,
        lang: typeof data.lang === 'string' ? data.lang : null,
        still: data.still === true, // "Pause motion", chosen on the page
        commentary: data.commentary === true, // the director's commentary, switched on in the strip
        keysOff: data.keysOff === true, // the one-letter shortcuts, turned off in the list of keys (src/keys.js)
        // Left the 404 by a link: which address, and when (the next real page says you came through the stage door).
        door: data.door && typeof data.door.path === 'string' && Number.isFinite(data.door.at) ? { path: data.door.path.slice(0, 60), at: data.door.at } : null,
        huntBest: Number.isInteger(data.huntBest) && data.huntBest > 0 ? data.huntBest : null, // "Find the understudy", in seconds
      };
    } catch {
      return blank();
    }
  }

  function save(data) {
    try {
      storage?.setItem(key, JSON.stringify(data));
      return true;
    } catch {
      return false;
    }
  }

  return {
    load,
    save,
    /** Count this 404 visit. Returns the visit number for tonight (1 = first). */
    recordVisit(path, best, now = Date.now()) {
      const data = load();
      if (now - data.last > NIGHT_MS) {
        data.visits = 0;
        data.lost = [];
      }
      data.visits += 1;
      data.last = now;
      data.lost = [{ path: String(path).slice(0, 200), best: best || '/', t: now }, ...data.lost.filter((x) => x.path !== path)].slice(0, max);
      save(data);
      return data.visits;
    },
    /** Remember that this costume has been performed for this visitor. Returns every role seen so far. */
    markSeen(type) {
      const data = load();
      if (type && !data.seen.includes(type)) data.seen.push(type);
      save(data);
      return data.seen;
    },
    set(field, value) {
      const data = load();
      data[field] = value;
      save(data);
    },
    forget() {
      try {
        storage?.removeItem(key);
        return true;
      } catch {
        return false;
      }
    },
  };
}
