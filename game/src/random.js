// A tiny seeded random source (mulberry32) and the shuffles the game builds on.
// The seed comes from ?seed=N; without one the game rolls its own, so every visit differs.
export function createRandom(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A new array with the items of `items` in a random order (Fisher-Yates). */
export function shuffle(rng, items) {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}

/** `count` distinct items drawn from `items`, in random order. */
export function draw(rng, items, count) {
  return shuffle(rng, items).slice(0, count);
}
