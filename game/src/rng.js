// rng.js — seeded randomness so a run of luck can be replayed with ?seed=.
// A tiny mulberry32 generator plus the few helpers the game actually needs.

export function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  return {
    next,
    range(lo, hi) { return lo + next() * (hi - lo); },
    int(lo, hi) { return lo + Math.floor(next() * (hi - lo + 1)); },
    chance(p) { return next() < p; },
    pick(list) { return list[Math.floor(next() * list.length)]; },
    // Weighted pick over [item, weight] pairs; zero weights never win.
    weighted(pairs) {
      let total = 0;
      for (const [, w] of pairs) total += Math.max(0, w);
      if (total <= 0) return pairs[0][0];
      let roll = next() * total;
      for (const [item, w] of pairs) {
        roll -= Math.max(0, w);
        if (roll <= 0) return item;
      }
      return pairs[pairs.length - 1][0];
    },
  };
}

// The seed is read once at load; ?seed= replays the same bites and weights.
export function seedFromUrl() {
  const raw = new URLSearchParams(location.search).get('seed');
  const n = raw === null ? NaN : Number(raw);
  return Number.isFinite(n) ? Math.floor(Math.abs(n)) : 20261213;
}
