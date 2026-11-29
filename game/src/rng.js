// Emberfall Foundry — rng.js
// One job: small deterministic random numbers. A mulberry32 generator the
// simulation, the renderer flicker and the screenshot scenes all share, so
// a shot with a fixed seed always paints the same world.

export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Pick -1 or +1 with equal odds.
export function randomSign(rng) {
  return rng() < 0.5 ? -1 : 1;
}

// Integer in [0, n).
export function randomInt(rng, n) {
  return Math.floor(rng() * n);
}
